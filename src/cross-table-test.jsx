import React, { useState, useMemo, useEffect } from 'react';
import tableData from './tableData.json';
import './cross-table-test.less';
import { Pagination } from 'antd';
import { CaretUpOutlined, CaretDownOutlined } from '@ant-design/icons';

const PAGE_SIZE = 50;

/**
 * @description 遍历 Map 的所有数值（Value）并求和
 * @param {Map<any, number>} map - 包含数值属性的 Map 对象
 * @returns {number} Map 中所有数值的总和
 */
const sumMapValues = (map) => {
	// 1. Map.prototype.values() 获取所有值（返回一个迭代器）
	//    const values = map.values(); 
	//    ⚠️ 注意：在 reduce 中可以直接使用 Map 的迭代器，无需先转为数组。

	// 2. 使用 reduce 方法将所有值累加起来
	//    Map 的 values() 方法返回一个迭代器，可以直接在 Array.from() 或 for...of 中使用，
	//    但为了兼容性和简洁性，这里先用 Array.from() 将其转为数组，再使用 reduce。

	const valuesArray = Array.from(map.values());

	const sum = valuesArray.reduce((accumulator, currentValue) => {
		// 最好进行类型检查，确保只对数字求和
		if (typeof currentValue === 'number') {
			return accumulator + currentValue;
		}
		// 如果值不是数字（尽管在您的示例中都是数字），则保持累加器不变
		return accumulator;
	}, 0); // 初始累加器值为 0

	return sum;
}
/**
 * 根据传入的最大索引，返回从数组开头到该索引位置的所有元素的连接字符串。
 * @param {Array<(string|number)>} arr - 要处理的原始数组，例如 ["gg", "fff", 2, "asd"]。
 * @param {number} maxIndex - 要包含在连接字符串中的最后一个元素的索引。
 * @returns {string} - 结果字符串。
 */
const getJoinedSlice = (arr, maxIndex) => {
	// 确保 maxIndex 是一个有效的数字，如果不是则默认为 0
	const safeIndex = Math.max(0, maxIndex);

	// 1. 使用 slice() 方法截取数组。
	//    slice(0, maxIndex + 1) 会从索引 0 开始，截取到 maxIndex 结束（但不包含 maxIndex + 1）。
	//    例如：如果 maxIndex = 1，截取 arr[0] 和 arr[1]。
	const sliced = arr.slice(0, safeIndex + 1);

	// 2. 使用 join('||') 将截取后的数组元素连接成字符串。
	return sliced.join('||');
};
/**
* 从指定索引开始向数组头部查找第一个 rowSpan > 1 的元素，并返回其 rowSpan 值。
* @param {Array<object>} dataArray - 包含 'rowSpan' 属性的对象数组。
* @param {number} startIndex - 开始查找的数组索引（包含此索引）。
* @returns {number|null} - 找到的第一个 rowSpan 值，如果没有找到则返回 null。
*/
const findPreviousRowSpanSimple = (dataArray, startIndex) => {
	// 1. 截取从 0 到 startIndex 的部分 (包含 startIndex)
	//    例如，从索引 3 开始，截取 [arr[0], arr[1], arr[2], arr[3]]
	const sliceToSearch = dataArray.slice(0, startIndex + 1);

	// 2. 将截取的部分反转，实现从后往前查找
	const reversedSlice = sliceToSearch.reverse();

	// 3. 查找第一个符合条件的元素
	const foundItem = reversedSlice.find(item => item && item.rowSpan > 1);

	// 4. 返回结果
	return foundItem ? foundItem.rowSpan : null;
};

/**
 * 根据 groupIdentifier[0] 分组（保持原始顺序），组内按 value 排序
 * 支持数字和中文字符串混合排序
 * @param {Array} data - 数据数组
 * @param {Object} [config]
 * @param {'asc'|'desc'} [config.order='asc'] - 组内排序顺序
 * @param {Function} [config.getSortValue] - 自定义获取排序值函数，默认 item => item.value
 * @returns {Array} 分组后按原始顺序、组内排序的结果
 */
const groupAndSortByFirstIdentifier = (data = [], config = {}) => {
	const { order = 'asc', getSortValue = item => item.value } = config;
	if (!Array.isArray(data)) return [];

	// 1️⃣ 按 groupIdentifier[0] 分组（保持出现顺序）
	const groupMap = new Map();

	for (const item of data) {
		const key = item.groupIdentifier?.[0];
		if (!groupMap.has(key)) {
			groupMap.set(key, []);
		}
		groupMap.get(key).push(item);
	}

	// 2️⃣ 每组内部按 value 排序（支持数字和中文）
	const sortedGroups = Array.from(groupMap.entries()).map(([key, items]) => {
		const sortedItems = [...items].sort((a, b) => {
			const va = getSortValue(a);
			const vb = getSortValue(b);

			const isANumber = typeof va === 'number';
			const isBNumber = typeof vb === 'number';

			let compareResult;
			if (isANumber && isBNumber) {
				compareResult = va - vb;
			} else {
				compareResult = String(va).localeCompare(String(vb), 'zh');
			}

			return order === 'asc' ? compareResult : -compareResult;
		});
		return sortedItems;
	});

	// 3️⃣ 展开所有分组（保持原始分组顺序）
	return sortedGroups.flat();
};

/**
 * 根据 groupIdentifier[0] 合并行，删除组内重复的单元格
 * 防止重复插入
 */
const mergeAndCleanByDate = (data) => {
	const result = structuredClone(data);

	const groupedByDate = result.reduce((acc, item) => {
		const date = item.groupIdentifier?.[0];
		if (!acc[date]) acc[date] = [];
		acc[date].push(item);
		return acc;
	}, {});

	const final = [];

	Object.keys(groupedByDate).forEach(date => {
		const groups = groupedByDate[date];

		const totalRows = groups.reduce((sum, g) => sum + (g.row?.length || 0), 0);

		groups.forEach((group, groupIdx) => {
			group.row.forEach((r, rowIdx) => {
				if (groupIdx === 0 && rowIdx === 0) {
					const hasDateCell = r.cells.some(cell => cell.value === date);
					if (!hasDateCell) {
						r.cells.unshift({
							value: date,
							colSpan: 1,
							rowSpan: totalRows
						});
					}
				} else {
					r.cells = r.cells.filter(cell => cell.value !== date);
				}
			});
			final.push(group);
		});
	});

	return final;
}

/**
 * 通用排序函数：支持数字和中文混合排序
 * @param {Array} data - 数据数组
 * @param {String} order - "asc" 或 "desc"
 * @param {Function} getValue - 获取排序值函数
 */
const sortMixedData = (data, order = 'asc', getValue = v => v.value) => {
	return [...data].sort((a, b) => {
		const va = getValue(a);
		const vb = getValue(b);

		// 判断是否为数字
		const isANumber = typeof va === 'number';
		const isBNumber = typeof vb === 'number';

		let compareResult;

		if (isANumber && isBNumber) {
			// 数字排序
			compareResult = va - vb;
		} else {
			// 中文或字符串排序（localeCompare 可以处理中文）
			compareResult = String(va).localeCompare(String(vb), 'zh');
		}

		return order === 'asc' ? compareResult : -compareResult;
	});
}



/**
 * 分组数据排序（保持分组整体顺序，可选组内排序）
 * @param {Array} data 原始行数组
 * @param {Object} config 配置 { columnIndex: 0, order: "asc" }
 */
const sortGroupedData = (data, config = {}, headers) => {
	const { columnIndex = 0, order = "asc" } = config;
	console.log(data, config, "====data, config======");
	console.log(headers, "====headers, headers======");

	//获取有多少列的数据
	let headersLen = headers[0].reduce((total, currentItem) => {
		const colspanValue = currentItem.colspan || 0;
		return total + colspanValue;
	}, 0);
	// 获取合并行 是哪几列，为下标结束
	let mergedRowEndIndex = data.find(item => item.cells?.length == headersLen)?.cells?.filter(f => f.rowSpan > 1)?.length - 1

	console.log(mergedRowEndIndex, "===mergedRowEndIndex=====mergedRowEndIndex");



	// 深拷贝原始数据
	// const rows = data.slice();
	const rows = structuredClone(data);


	// 分组 map，保持分组插入顺序
	const groupMap = new Map();
	const groupOrder = []; // 用于保持原始分组顺序
	const getGroupKey = (groupIdentifier) => {
		if (!Array.isArray(groupIdentifier) || groupIdentifier.length === 0) return "__NO_GROUP__";
		return groupIdentifier.join("||");
	};
	const getIndexNum = (items) => {
		let len = items?.length - items?.filter(f => f.rowSpan == 1)?.length
		return len || 1;
	};


	let rowSpanMap = new Map();
	rows.reduce((prev, cur, index, arr) => {
		let oneCell = cur.cells?.[columnIndex]
		let curGroupIdentifier = getJoinedSlice(cur?.groupIdentifier, columnIndex)

		if (oneCell?.rowSpan > 1) {
			if (!rowSpanMap.has(curGroupIdentifier)) {
				rowSpanMap.set(curGroupIdentifier, sumMapValues(rowSpanMap) + oneCell?.rowSpan)
			}
		} else {
			// 就找到当前最近的 rowSpan大于1的为 合并数据的 起始位置
			console.log("-------");
			if (!rowSpanMap.has(curGroupIdentifier)) {
				curGroupIdentifier = getJoinedSlice(cur?.groupIdentifier, cur?.groupIdentifier?.length - 1)
				let rowSpanL = findPreviousRowSpanSimple(cur.cells, cur?.groupIdentifier?.length)
				// console.log(rowSpanL, "====rowSpanL====");
				// console.log(cur, "====cur====");
				// console.log(sumMapValues(rowSpanMap), "====sumMapValues(rowSpanMap)====");
				rowSpanMap.set(curGroupIdentifier, sumMapValues(rowSpanMap) + rowSpanL)
			}
		}

		console.log(curGroupIdentifier, "===curGroupIdentifier====");
		console.log(rowSpanMap.get(curGroupIdentifier), "===rowSpan[curGroupIdentifier] ====");

		if (rowSpanMap.get(curGroupIdentifier) >= index) {
			if (!groupMap.has(curGroupIdentifier)) {
				groupMap.set(curGroupIdentifier, []);
				groupMap.get(curGroupIdentifier).push(cur);
				groupOrder.push(curGroupIdentifier)

			} else {
				groupMap.get(curGroupIdentifier).push(cur);
			}
		}
		return [...prev, cur]
	}, [])




	let result = [];
	console.log(groupMap, "====groupMap===");
	console.log(groupOrder, "====groupOrder===");
	console.log(rowSpanMap, "====rowSpan===");

	// debugger


	// 判断是不是在合并列
	if (mergedRowEndIndex >= columnIndex) {

		for (const key of groupOrder) {
			const groupRows = groupMap.get(key);
			let sortedRows = []
			sortedRows = groupRows
				.reduce((pre, row, idx, arr) => {
					let sortValue
					console.log(pre, row, idx, arr, "====row, idx, arr");
					// sortValue = arr[0].cells[columnIndex]?.value
					sortValue = row.groupIdentifier[columnIndex]

					let findItem = pre?.find(f => f.value == sortValue)
					if (findItem) {
						findItem.row.push(row)
						return [...pre]
					} else {
						return [...pre, {
							row: [row],
							groupIdentifier: row.groupIdentifier,
							value: sortValue, origIndex: idx
						}]
					}

				}, []);

			console.log(sortedRows, "======sortedRows=====sortedRows==1111111111111==");

			// debugger
			result.push(...sortedRows)
		}
		if (columnIndex == 0) {
			// result = result.sort((a, b) => {
			// 	if (order === 'asc') return a.value - b.value;
			// 	else return b.value - a.value;
			// })

			result = sortMixedData(result, order, v => v.value)



			result = result.reduce((pre, v) => {
				return [...pre, ...v.row]
			}, [])
		} else {
			console.log(result, "======result====result===result===1111111111111111111111111111");
			result = groupAndSortByFirstIdentifier(result, { order })
			console.log(result, "======result====result===result222222222222222222222222222222");
			const merged = mergeAndCleanByDate(result);
			console.log(merged, "======merged====merged===merged111111111111111111111111111111");
			result = merged
			debugger
			result = result.reduce((pre, v) => {
				return [...pre, ...v.row]
			}, [])
		}
		console.log(result, "=====11111111111111111111111111=========");
		debugger
	} else {
		for (const key of groupOrder) {
			const groupRows = groupMap.get(key);
			let sortedRows = []
			sortedRows = groupRows
				.reduce((pre, row, idx, arr) => {
					let sortValue
					console.log(pre, row, idx, arr, "====row, idx, arr");

					if (row.cells?.find(f => f?.rowSpan > 1)) {
						let filterData = row.cells?.filter(f => f?.rowSpan == 1)
						let rowSpanLen = row.cells?.length - filterData?.length

						// 需要补几个才满
						let headersLenTolo = headersLen - row.cells?.length

						let lenx = 0
						if (headersLenTolo > 0) {
							lenx = columnIndex - headersLenTolo - rowSpanLen
						} else {
							lenx = columnIndex - rowSpanLen
						}


						sortValue = filterData?.[lenx]?.value

					} else {
						// 需要补几个才满
						let headersLenTolo = headersLen - row.cells?.length
						let lenx = columnIndex - headersLenTolo
						sortValue = row.cells?.[lenx]?.value
					}

					return [...pre, { row, value: sortValue, origIndex: idx }]
				}, [])
			sortedRows = sortMixedData(sortedRows, order, v => v.value)

			sortedRows = sortedRows.map((v, index, arr) => {

				console.log(v, "====v=====");
				console.log(index, "====index=====");
				console.log(arr, "====arr=====");
				// 找到这组排序后的数据中，的起始 合并数据  不在合并内的排序
				v.row.cells?.map((cur, cellsindex, rarr) => {
					let isCurgroupIdentifier = v?.row?.groupIdentifier?.length ? rarr?.filter((f) => v?.row?.groupIdentifier?.includes(f.value))?.length : false
					// 在当前分组中找到 符合条件的 第一个大组分组 分组赋值给当前的分组并且删除不该存在的  合并数据
					if (v?.row?.groupIdentifier?.length && (cellsindex == 0) && (rarr?.length > 1) && !isCurgroupIdentifier) {
						arr = arr?.map((arrItem) => {
							let addFilter = arrItem?.row?.cells?.filter((f) => v?.row?.groupIdentifier?.includes(f.value))
							// console.log(addFilter, "====addFilter====addFilter");
							if (addFilter?.length) {
								arrItem?.row?.cells?.splice(0, addFilter?.length)
								arr[0]?.row?.cells.splice(0, 0, ...addFilter)
							}
							return arrItem
						})
					}
					return cur
				})
				return v
			});
			console.log(sortedRows, "======sortedRows=====sortedRows====");
			debugger
			sortedRows = sortedRows.reduce((pre, v) => {
				return [...pre, v.row]
			}, [])
			console.log(sortedRows, "====sortedRows=====2222222222===");
			result.push(...sortedRows);
		}
	}

	console.log(result, "=====sortGroupedData====result===result===");
	debugger
	return result;
};


const AppTable = ({ isShowSort = true }) => {
	const { headers, rows } = tableData;
	const [currentPage, setCurrentPage] = useState(1);
	const [sortConfig, setSortConfig] = useState({ columnIndex: null, order: null });
	const [currentData, setCurrentData] = useState(rows);

	// 计算每个表头单元格对应的实际列索引
	const getActualColumnIndex = (headerRowIndex, headerColIndex) => {
		let actualColIndex = 0;
		const headerRow = headers[headerRowIndex];

		for (let i = 0; i < headerColIndex; i++) {
			actualColIndex += headerRow[i].colspan || 1;
		}

		return actualColIndex;
	};

	// 获取分组标识 - 用于处理合并单元格的情况
	const getGroupIdentifier = (rows) => {
		// activeSpans 结构 [{ value, remaining }] 表示当前行仍有效的合并单元格
		let activeSpans = [];

		return rows.reduce((acc, row) => {
			// 先减少每个 activeSpan 的 remaining
			activeSpans = activeSpans
				.map(span => ({ ...span, remaining: span.remaining - 1 }))
				.filter(span => span.remaining > 0); // 剩余行数大于0才保留

			// 当前行新的 rowSpan>1 单元格
			const newSpans = row.cells
				.filter(cell => cell.rowSpan > 1)
				.map(cell => ({ value: cell.value, remaining: cell.rowSpan }));

			// 更新 activeSpans
			activeSpans = [...activeSpans, ...newSpans];

			// 每行的 groupIdentifier 为当前有效 activeSpans 的值
			acc.push({
				...row,
				groupIdentifier: activeSpans.map(span => span.value)
			});

			return acc;
		}, []);
	};

	// 预处理数据：为每行添加分组信息
	const processedRows = useMemo(() => {
		return getGroupIdentifier(rows);
	}, [rows]);

	// 处理排序点击
	const handleSort = (headerRowIndex, headerColIndex, header) => {
		if (!header.title || !isShowSort) return;

		const actualColIndex = getActualColumnIndex(headerRowIndex, headerColIndex);

		setSortConfig((prev) => {
			if (prev.columnIndex !== actualColIndex) {
				return { columnIndex: actualColIndex, order: 'asc' };
			} else {
				if (prev.order === 'asc') {
					return { columnIndex: actualColIndex, order: 'desc' };
				} else if (prev.order === 'desc') {
					return { columnIndex: null, order: null };
				} else {
					return { columnIndex: actualColIndex, order: 'asc' };
				}
			}
		});
		setCurrentPage(1);
	};

	// 排序后的数据
	useEffect(() => {

		console.log(sortConfig, "===sortConfig===");
		console.log(processedRows, "===processedRows===");

		if (!sortConfig.order || sortConfig.columnIndex === null) {
			setCurrentData(() => processedRows)
			return
		}
		// 如果是分组列，需要特殊处理以保持分组结构
		let sortedGroups = sortGroupedData(processedRows, sortConfig, headers);
		console.log(sortedGroups, "===分组排序==sortedGroups===sortedGroups==sortedGroups");
		setCurrentData(() => sortedGroups)

	}, [processedRows, sortConfig]);

	// 当前页数据
	// const startIndex = (currentPage - 1) * PAGE_SIZE;
	// const endIndex = startIndex + PAGE_SIZE;
	// // let currentRows = sortedRows.slice(startIndex, endIndex)
	// const [currentRows, setCurrentRows] = useState([]);


	// useEffect(() => {
	// 	if (!currentData?.length) return
	// 	console.log(currentData, "====currentData");
	// 	setCurrentRows(() => currentData.slice(startIndex, endIndex))
	// }, [currentData])


	// 获取排序图标
	const getSortIcon = (headerRowIndex, headerColIndex, header) => {
		if (!header.title || !isShowSort) return null;

		const actualColIndex = getActualColumnIndex(headerRowIndex, headerColIndex);
		const isActive = sortConfig.columnIndex === actualColIndex;
		const isAsc = isActive && sortConfig.order === 'asc';
		const isDesc = isActive && sortConfig.order === 'desc';

		return (
			<span className="sort-icons">
				<CaretUpOutlined
					className={`sort-icon ${isAsc ? 'active' : ''}`}
				/>
				<CaretDownOutlined
					className={`sort-icon ${isDesc ? 'active' : ''}`}
				/>
			</span>
		);
	};

	return (
		<div className="cross-table-container">
			<div className="cross-table-wrapper">
				<table border="1">
					<thead>
						{headers.map((headerRow, rowIndex) => (
							<tr key={rowIndex}>
								{headerRow.map((header, colIndex) => (
									<th
										key={colIndex}
										rowSpan={header.rowspan || 1}
										colSpan={header.colspan || 1}
										className={header.title && isShowSort ? 'sortable' : ''}
										onClick={() => handleSort(rowIndex, colIndex, header)}
									>
										<div className="th-content">
											<span>{header.title || '\u00A0'}</span>
											{getSortIcon(rowIndex, colIndex, header)}
										</div>
									</th>
								))}
							</tr>
						))}
					</thead>
					<tbody>
						{currentData.map((row, rowIndex) => (
							<tr
								key={row.id}
								className={rowIndex % 2 === 0 ? 'even-row' : 'odd-row'}
							>
								{row.cells.map((cell, cellIndex) =>
									!cell ? null : (
										<td
											key={cellIndex}
											rowSpan={cell.rowSpan || 1}
											colSpan={cell.colSpan || 1}
										>
											{cell.value ?? '\u00A0'}
										</td>
									)
								)}
							</tr>
						))}
					</tbody>
				</table>
			</div>

			<div className="pagination-wrapper">
				<Pagination
					current={currentPage}
					pageSize={PAGE_SIZE}
					total={rows?.length}
					showSizeChanger
					pageSizeOptions={['50', '100', '200']}
					onChange={(page) => {
						setCurrentPage(page);
					}}
					onShowSizeChange={(current, size) => {
						setCurrentPage(1);
					}}
				/>
			</div>
		</div>
	);
};

export default AppTable;