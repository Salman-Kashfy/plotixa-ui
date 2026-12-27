import {useState} from 'react'
import {BrowserRouter as Router, Route, Routes} from "react-router-dom";
import './App.css'
import {AdminContext} from './hooks/AdminContext';
import {ToastContext} from './hooks/ToastContext';
import {constants, ROUTES, PERMISSIONS} from "./utils/constants";

// App Layout
import AuthLayoutRoute from "./layouts/AuthLayout";
import DashboardLayoutRoute from "./layouts/DashboardLayout";

// Pages
import Dashboard from "./pages/dashboard/Dashboard";
import Signin from "./pages/auth/Signin";
import ForgotPassword from "./pages/auth/ForgotPassword";
import Invitation from "./pages/auth/Invitation";
import Expense from "./pages/expense/Expense";
import CreateExpense from "./pages/expense/CreateExpense";
import EditExpense from "./pages/expense/EditExpense";
import Plot from "./pages/plot/Plot";
import CreatePlot from "./pages/plot/CreatePlot";
import EditPlot from "./pages/plot/EditPlot";
import Plc from "./pages/plc/Plc";
import Settings from "./pages/settings/Settings";
import Customer from "./pages/customer/Customer";
import CreateCustomer from "./pages/customer/CreateCustomer";
import EditCustomer from "./pages/customer/EditCustomer";
import ViewCustomer from "./pages/customer/ViewCustomer";
import Token from "./pages/token/Token";
import Booking from "./pages/booking/Booking";
import CreateBookingPage from "./pages/booking/CreateBooking";
import EditBookingPage from "./pages/booking/EditBooking";
import Report from './pages/reports/Report';
import RecoveryReport from './pages/reports/Recovery';
import CollectionReport from './pages/reports/Collection';
import User from './pages/user/User';
import CreateUser from './pages/user/CreateUser';
import EditUser from './pages/user/EditUser';
import Subscription from './pages/subscription/Subscription';
import PendingPayments from './pages/subscription/PendingPayments';

// Supporting Components
import PermissionDenied from "./components/PermissionDenied";

function App() {
    const storageKey = constants.LOCAL_STORAGE_TOKEN;
    const storageAdmin = constants.LOCAL_STORAGE_ADMIN;
    const storagePermission = constants.LOCAL_STORAGE_PERMISSIONS;
    const storageProjectUuid = constants.PROJECT_UUID;
    const [loggedIn, setLoggedIn] = useState(!!localStorage.getItem(storageAdmin));
    const [admin, setAdmin] = useState(JSON.parse(localStorage.getItem(storageAdmin)) || {});
    const [permissions, setPermissions] = useState(JSON.parse(localStorage.getItem(storagePermission)) || []);
    const [token, setToken] = useState(localStorage.getItem(storageKey) ? localStorage.getItem(storageKey) : false);
    const [projectUuid, setProjectUuid] = useState(localStorage.getItem(storageProjectUuid) ? localStorage.getItem(storageProjectUuid) : '');
    const [projects, setProjects] = useState(JSON.parse(localStorage.getItem('USER_PROJECTS')) || []);
    const userData = {loggedIn, admin, permissions, token, projectUuid, projects, setLoggedIn, setAdmin, setToken, setPermissions, setProjectUuid, setProjects};

    const [toast, setToast] = useState(false);
    const [toastSeverity, setToastSeverity] = useState('info');
    const [toastMessage, setToastMessage] = useState('');
    const toastData = { toast, setToast, toastSeverity, setToastSeverity, toastMessage, setToastMessage }

    return (
        <AdminContext.Provider value={userData}>
            <ToastContext.Provider value={toastData}>
                <Router>
                    <Routes>
                        <Route path={ROUTES.DASHBOARD} element={<DashboardLayoutRoute isAuth={true} component={Dashboard} />} />
                        <Route path={ROUTES.FORBIDDEN} element={<DashboardLayoutRoute isAuth={true} component={PermissionDenied} permissionName={false} />} />
                        <Route path={ROUTES.AUTH.LOGIN} element={<AuthLayoutRoute isAuth={false} component={Signin} />} />
                        <Route path={ROUTES.AUTH.FORGOT_PASSWORD} element={<AuthLayoutRoute isAuth={false} component={ForgotPassword} />} />
                        <Route path={ROUTES.AUTH.INVITATION} element={<AuthLayoutRoute isAuth={false} component={Invitation} />} />
                        <Route path={ROUTES.EXPENSE.LIST} element={<DashboardLayoutRoute isAuth={true} component={Expense} permissionName={PERMISSIONS.EXPENSE.LIST} />} />
                        <Route path={ROUTES.EXPENSE.CREATE} element={<DashboardLayoutRoute isAuth={true} component={CreateExpense} permissionName={PERMISSIONS.EXPENSE.UPSERT} />} />
                        <Route path={ROUTES.EXPENSE.EDIT()} element={<DashboardLayoutRoute isAuth={true} component={EditExpense} permissionName={PERMISSIONS.EXPENSE.UPSERT} />} />
                        <Route path={ROUTES.PLOT.LIST} element={<DashboardLayoutRoute isAuth={true} component={Plot} permissionName={PERMISSIONS.PLOT.LIST} />} />
                        <Route path={ROUTES.PLOT.CREATE} element={<DashboardLayoutRoute isAuth={true} component={CreatePlot} permissionName={PERMISSIONS.PLOT.CREATE} />} />
                        <Route path={ROUTES.PLOT.EDIT()} element={<DashboardLayoutRoute isAuth={true} component={EditPlot} permissionName={PERMISSIONS.PLOT.UPDATE} />} />
                        <Route path={ROUTES.PLC.LIST} element={<DashboardLayoutRoute isAuth={true} component={Plc} permissionName={PERMISSIONS.PLC.LIST} />} />
                        <Route path={ROUTES.SETTINGS} element={<DashboardLayoutRoute isAuth={true} component={Settings} permissionName={PERMISSIONS.SETTINGS.LIST} />} />
                        <Route path={ROUTES.CUSTOMER.LIST} element={<DashboardLayoutRoute isAuth={true} component={Customer} permissionName={PERMISSIONS.CUSTOMER.LIST} />} />
                        <Route path={ROUTES.CUSTOMER.CREATE} element={<DashboardLayoutRoute isAuth={true} component={CreateCustomer} permissionName={PERMISSIONS.CUSTOMER.CREATE} />} />
                        <Route path={ROUTES.CUSTOMER.EDIT()} element={<DashboardLayoutRoute isAuth={true} component={EditCustomer} permissionName={PERMISSIONS.CUSTOMER.UPDATE} />} />
                        <Route path={ROUTES.CUSTOMER.VIEW()} element={<DashboardLayoutRoute isAuth={true} component={ViewCustomer} permissionName={PERMISSIONS.CUSTOMER.LIST} />} />
                        <Route path={ROUTES.TOKEN.LIST} element={<DashboardLayoutRoute isAuth={true} component={Token} permissionName={PERMISSIONS.TOKEN.LIST} />} />
                        <Route path={ROUTES.BOOKING.LIST} element={<DashboardLayoutRoute isAuth={true} component={Booking} permissionName={PERMISSIONS.BOOKING.LIST} />} />
                        <Route path={ROUTES.BOOKING.CREATE} element={<DashboardLayoutRoute isAuth={true} component={CreateBookingPage} permissionName={PERMISSIONS.BOOKING.UPSERT} />} />
                        <Route path={ROUTES.BOOKING.EDIT()} element={<DashboardLayoutRoute isAuth={true} component={EditBookingPage} permissionName={PERMISSIONS.BOOKING.UPSERT} />} />
                        <Route path={ROUTES.REPORTS.REPORT} element={<DashboardLayoutRoute isAuth={true} component={Report} permissionName={[PERMISSIONS.REPORT.RECOVERY, PERMISSIONS.REPORT.COLLECTION]} />} />
                        <Route path={ROUTES.REPORTS.RECOVERY} element={<DashboardLayoutRoute isAuth={true} component={RecoveryReport} permissionName={PERMISSIONS.REPORT.RECOVERY} />} />
                        <Route path={ROUTES.REPORTS.COLLECTION} element={<DashboardLayoutRoute isAuth={true} component={CollectionReport} permissionName={PERMISSIONS.REPORT.COLLECTION} />} />
                        <Route path={ROUTES.USER.LIST} element={<DashboardLayoutRoute isAuth={true} component={User} permissionName={PERMISSIONS.USER.LIST} />} />
                        <Route path={ROUTES.USER.CREATE} element={<DashboardLayoutRoute isAuth={true} component={CreateUser} permissionName={PERMISSIONS.USER.UPSERT} />} />
                        <Route path={ROUTES.USER.EDIT()} element={<DashboardLayoutRoute isAuth={true} component={EditUser} permissionName={PERMISSIONS.USER.UPSERT} />} />
                        <Route path={ROUTES.SUBSCRIPTION.VIEW} element={<DashboardLayoutRoute isAuth={true} component={Subscription} permissionName={PERMISSIONS.SUBSCRIPTION.VIEW} />} />
                        <Route path={ROUTES.SUBSCRIPTION.PENDING_PAYMENTS} element={<DashboardLayoutRoute isAuth={true} component={PendingPayments} permissionName={PERMISSIONS.SUBSCRIPTION.PENDING_PAYMENT} />} />
                    </Routes>
                </Router>
            </ToastContext.Provider>
        </AdminContext.Provider>
    )
}

export default App