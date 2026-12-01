// Inside VerifyPhoneModal.jsx:
import { useNavigate } from 'react-router-dom';

// Inside component:
const navigate = useNavigate();

const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');

    if (!/^\d{6}$/.test(otpInput)) {
        return setError('Enter the 6-digit verification code.');
    }

    setLoading(true);
    try {
        const res = await axios.post(
            'http://127.0.0.1:8000/api/accounts/phone/verify-otp/',
            { phone_number: phoneInput, otp: otpInput },
            { headers: { Authorization: `Bearer ${token}` } }
        );
        dispatch(setVerifiedPhone(res.data.phone_number));

        if (onClose) {
            onClose(res.data.phone_number);
        } else {
            navigate('/home', { replace: true });
        }
    } catch (err) {
        setError(err.response?.data?.error || 'Invalid or expired OTP.');
    } finally {
        setLoading(false);
    }
};