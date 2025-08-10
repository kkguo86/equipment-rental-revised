import Layout from "./Layout.jsx";

import Equipment from "./Equipment";

import MyRequests from "./MyRequests";

import AdminRequests from "./AdminRequests";

import Calendar from "./Calendar";

import ManageEquipment from "./ManageEquipment";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    Equipment: Equipment,
    
    MyRequests: MyRequests,
    
    AdminRequests: AdminRequests,
    
    Calendar: Calendar,
    
    ManageEquipment: ManageEquipment,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Equipment />} />
                
                
                <Route path="/Equipment" element={<Equipment />} />
                
                <Route path="/MyRequests" element={<MyRequests />} />
                
                <Route path="/AdminRequests" element={<AdminRequests />} />
                
                <Route path="/Calendar" element={<Calendar />} />
                
                <Route path="/ManageEquipment" element={<ManageEquipment />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}