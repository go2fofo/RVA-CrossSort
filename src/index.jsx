/*
 * @Author: whq
 * @Date: 2025-11-07 15:28:45
 * @LastEditTime: 2025-11-07 15:36:52
 * @LastEditors: whq
 * @Description: 
 * @FilePath: /RVA-CrossSort/src/index.jsx
 */

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import CrossTable from './components/CrossTable/index.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CrossTable/>
  </StrictMode>,
)
