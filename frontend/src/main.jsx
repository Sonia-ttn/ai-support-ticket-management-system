import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { store } from './app/store.js';
import App from './App.jsx';
import './index.css';

// Application entry point (task 1.2). Mounts <App/> inside the Redux <Provider>
// (using the placeholder store for now) and the BrowserRouter. The store is
// properly configured with feature slices in tasks 9.1 / 10.5.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);
