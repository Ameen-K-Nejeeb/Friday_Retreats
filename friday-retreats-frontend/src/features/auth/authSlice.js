import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';

const LOGIN_URL = 'http://127.0.0.1:8000/api/accounts/login/';
const GOOGLE_AUTH_URL = 'http://127.0.0.1:8000/api/accounts/google-auth/';

const getInitialAuthState = () => {
    const token = localStorage.getItem('token');
    if (!token) {
        return {
            token: null,
            role: null,
            email: null,
            frCoins: 0,
            fullName: '',
            avatarUrl: null,
            roleDisplay: 'Administrator',
        };
    }
    try {
        const decoded = jwtDecode(token);
        if (decoded.exp && decoded.exp * 1000 < Date.now()) {
            localStorage.removeItem('token');
            localStorage.removeItem('refresh');
            localStorage.removeItem('fullName');
            localStorage.removeItem('avatarUrl');
            localStorage.removeItem('roleDisplay');
            return {
                token: null,
                role: null,
                email: null,
                frCoins: 0,
                fullName: '',
                avatarUrl: null,
                roleDisplay: 'Administrator',
            };
        }
        return {
            token,
            role: decoded.role || null,
            email: decoded.email || null,
            frCoins: decoded.fr_coins_balance || 0,
            fullName: localStorage.getItem('fullName') || '',
            avatarUrl: localStorage.getItem('avatarUrl') || null,
            roleDisplay: localStorage.getItem('roleDisplay') || 'Administrator',
        };
    } catch {
        localStorage.removeItem('token');
        localStorage.removeItem('refresh');
        localStorage.removeItem('fullName');
        localStorage.removeItem('avatarUrl');
        localStorage.removeItem('roleDisplay');
        return {
            token: null,
            role: null,
            email: null,
            frCoins: 0,
            fullName: '',
            avatarUrl: null,
            roleDisplay: 'Administrator',
        };
    }
};

export const loginUser = createAsyncThunk(
    'auth/loginUser',
    async ({ email, password }, { rejectWithValue }) => {
        try {
            const response = await axios.post(LOGIN_URL, { email, password });
            const { access, refresh } = response.data;
            const decoded = jwtDecode(access);

            localStorage.setItem('token', access);
            localStorage.setItem('refresh', refresh);

            return {
                token: access,
                role: decoded.role,
                email: decoded.email,
                frCoins: decoded.fr_coins_balance || 0,
            };
        } catch (err) {
            return rejectWithValue(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                'Invalid email or password'
            );
        }
    }
);

export const googleLoginUser = createAsyncThunk(
    'auth/googleLoginUser',
    async (accessToken, { rejectWithValue }) => {
        try {
            const response = await axios.post(GOOGLE_AUTH_URL, {
                access_token: accessToken,
            });
            const { access, refresh } = response.data;
            const decoded = jwtDecode(access);

            localStorage.setItem('token', access);
            localStorage.setItem('refresh', refresh);

            return {
                token: access,
                role: decoded.role,
                email: decoded.email,
                frCoins: decoded.fr_coins_balance || 0,
            };
        } catch (err) {
            return rejectWithValue(
                err.response?.data?.error || 'Google authentication failed.'
            );
        }
    }
);

const initialState = {
    ...getInitialAuthState(),
    loading: false,
    error: null,
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        updateProfileState: (state, action) => {
            const { fullName, email, avatarUrl, roleDisplay, phoneNumber, role, permissions } = action.payload;
            if (fullName !== undefined) {
                state.fullName = fullName;
                localStorage.setItem('fullName', fullName);
            }
            if (email !== undefined) {
                state.email = email;
            }
            if (avatarUrl !== undefined) {
                state.avatarUrl = avatarUrl;
                if (avatarUrl) localStorage.setItem('avatarUrl', avatarUrl);
                else localStorage.removeItem('avatarUrl');
            }
            if (roleDisplay !== undefined) {
                state.roleDisplay = roleDisplay;
                localStorage.setItem('roleDisplay', roleDisplay);
            }
            if (role !== undefined && role !== null) {
                state.role = role;
            }
            if (permissions !== undefined) {
                state.permissions = permissions;
            }
            if (phoneNumber !== undefined) {
                state.phoneNumber = phoneNumber;
                localStorage.setItem('phoneNumber', phoneNumber);
                if (phoneNumber) {
                    state.requiresPhoneVerification = false;
                    localStorage.setItem('requiresPhoneVerification', 'false');
                }
            }
        },
        logout: (state) => {
            state.token = null;
            state.role = null;
            state.email = null;
            state.frCoins = 0;
            state.fullName = '';
            state.avatarUrl = null;
            state.roleDisplay = 'Administrator';
            state.error = null;
            localStorage.removeItem('token');
            localStorage.removeItem('refresh');
            localStorage.removeItem('fullName');
            localStorage.removeItem('avatarUrl');
            localStorage.removeItem('roleDisplay');
        },
        clearError: (state) => {
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(loginUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(loginUser.fulfilled, (state, action) => {
                state.loading = false;
                state.token = action.payload.token;
                state.role = action.payload.role;
                state.email = action.payload.email;
                state.frCoins = action.payload.frCoins;
            })
            .addCase(loginUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(googleLoginUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(googleLoginUser.fulfilled, (state, action) => {
                state.loading = false;
                state.token = action.payload.token;
                state.role = action.payload.role;
                state.email = action.payload.email;
                state.frCoins = action.payload.frCoins;
            })
            .addCase(googleLoginUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            });
    },
});

export const { updateProfileState, logout, clearError } = authSlice.actions;
export default authSlice.reducer;