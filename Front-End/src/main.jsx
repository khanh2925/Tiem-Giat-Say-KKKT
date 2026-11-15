import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider, App as AntApp } from 'antd';
import viVN from 'antd/locale/vi_VN';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import { AuthProvider } from './context/AuthContext';
import './assets/kkkt.css';   // CSS chung nạp TRƯỚC, để CSS riêng của từng màn được phép ghi đè
import App from './App';

dayjs.locale('vi');

// Giao diện chung của Ant Design: màu thương hiệu, phông chữ, bo góc. Đổi ở đây là cả app đổi theo.
const theme = {
  token: {
    colorPrimary: '#0A66C2',
    colorSuccess: '#16A34A',
    colorWarning: '#D97706',
    colorError: '#DC2626',
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif",
    fontSize: 14,
    borderRadius: 8,
    controlHeight: 38
  },
  components: {
    Table: { headerBg: '#F1F4F8' },
    Menu: { itemHeight: 34, itemMarginBlock: 2, itemSelectedBg: '#EEF4FC' },
    Form: { itemMarginBottom: 14, verticalLabelPadding: '0 0 4px' },
    Layout: { siderBg: '#FFFFFF', headerBg: '#FFFFFF', bodyBg: '#FAFBFD' }
  }
};

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ConfigProvider locale={viVN} theme={theme}>
      {/* AntApp: cho các màn dùng message / modal của Ant Design qua App.useApp() */}
      <AntApp>
        <BrowserRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  </React.StrictMode>
);
