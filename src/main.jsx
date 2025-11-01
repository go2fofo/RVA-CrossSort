/*
 * @Author: whq
 * @Date: 2025-10-30 09:12:47
 * @LastEditTime: 2025-10-30 11:38:08
 * @LastEditors: whq
 * @Description: 
 * @FilePath: /vite-react-demo/src/main.jsx
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import CrossTableTest from './cross-table-test.jsx'



createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* <App /> */}
    <CrossTableTest/>
  </StrictMode>,
)
