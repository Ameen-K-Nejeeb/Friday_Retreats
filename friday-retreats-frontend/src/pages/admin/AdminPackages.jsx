import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useOutletContext, useNavigate, useLocation } from 'react-router-dom';

const HOTELS_API = 'http://127.0.0.1:8000/api/hotels';
const PACKAGES_API = 'http://127.0.0.1:8000/api/hotels/packages';

const DEFAULT_MEAL_PLANS = [
    {
        code: 'EP',
        label: 'EP — Room Only',
        description: 'Accommodation only; meals billed à la carte',
        price_per_person_per_night: 0,
        is_default: false,
    },
    {
        code: 'CP',
        label: 'CP — Breakfast Included',
        description: 'Daily Kerala & continental buffet breakfast',
        price_per_person_per_night: 650,
        is_default: true,
    },
    {
        code: 'MAP',
        label: 'MAP — Breakfast & Dinner',
        description: 'Daily breakfast plus 3-course estate dinner',
        price_per_person_per_night: 1450,
        is_default: false,
    },
    {
        code: 'AP',
        label: 'AP — All Meals Included',
        description: 'Breakfast, lunch, evening tea & dinner',
        price_per_person_per_night: 2200,
        is_default: false,
    },
];

const DEFAULT_ITINERARY = [
    {
        day_number: 1,
        title: 'Arrival & Tea Estate Sunset Walk',
        description: 'Welcome herbal drink, check-in, and guided evening walk through misty plantations.',
        activities: ['Welcome Drink', 'Plantation Walk', 'Campfire Dinner'],
    },
    {
        day_number: 2,
        title: 'Sunrise Viewpoint & Wellness Session',
        description: 'Early morning ridge trek followed by traditional Ayurvedic rejuvenation.',
        activities: ['Sunrise Trek', 'Ayurvedic Spa', 'Chef Tasting Menu'],
    },
];

const INITIAL_FORM = {
    hotel: '',
    default_room_type: '',
    title: '',
    tagline: '',
    description: '',
    category: 'NATURE',
    duration_nights: 2,
    duration_days: 3,
    base_price: '',
    max_guests: 2,
    fr_coins_reward: 150,
    inclusionsText: 'Guided Plantation Walk, Welcome Drink, Evening Bonfire, Wi-Fi',
    exclusionsText: 'Personal Expenses, Laundry, Airport Transfers',
    highlightsText: 'Panoramic Valley View, Organic Estate Dining, Private Balcony',
    is_featured: false,
    is_active: true,
};

const STEPS = [
    { num: 1, key: 'STAY', label: '1. Host Property & Room' },
    { num: 2, key: 'DETAILS', label: '2. Package Details & Media' },
    { num: 3, key: 'MEALS', label: '3. Meal Plans' },
    { num: 4, key: 'ITINERARY', label: '4. Itinerary' },
    { num: 5, key: 'REVIEW', label: '5. Review & Confirm' },
];

const AdminPackages = () => {
    const { token, role } = useSelector((state) => state.auth);
    const { hasPermission } = useOutletContext() || {};

    const navigate = useNavigate();
    const location = useLocation();
    const isStaffPortal = location.pathname.startsWith('/staff');

    const isAdmin = role === 'ADMIN';
    const canCreate = isAdmin || !hasPermission || hasPermission('packages.create');
    const canEdit =
        isAdmin || !hasPermission || hasPermission('packages.edit') || hasPermission('packages.update');
    const canDelete = isAdmin;

    const [packages, setPackages] = useState([]);
    const [hotels, setHotels] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL');

    // 5-Step Modal Wizard State
    const [modalOpen, setModalOpen] = useState(false);
    const [currentStep, setCurrentStep] = useState(1);
    const [propertySearch, setPropertySearch] = useState('');
    const [editingPkg, setEditingPkg] = useState(null);
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [mealPlans, setMealPlans] = useState(DEFAULT_MEAL_PLANS);
    const [itinerary, setItinerary] = useState(DEFAULT_ITINERARY);

    // Cover & Multi-Image Gallery State
    const [coverFile, setCoverFile] = useState(null);
    const [coverPreview, setCoverPreview] = useState('');
    const [galleryFiles, setGalleryFiles] = useState([]);
    const [galleryPreviews, setGalleryPreviews] = useState([]);
    const [existingGallery, setExistingGallery] = useState([]);

    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [toastMsg, setToastMsg] = useState('');

    const showToast = (msg) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(''), 3500);
    };

    const fetchPackagesAndHotels = useCallback(async () => {
        if (!token) return;
        setLoading(true);
        try {
            const headers = { Authorization: `Bearer ${token}` };
            const [pkgRes, hotelRes] = await Promise.all([
                axios.get(`${PACKAGES_API}/`, {
                    headers,
                    params: {
                        ...(search.trim() ? { search: search.trim() } : {}),
                        ...(categoryFilter !== 'ALL' ? { category: categoryFilter } : {}),
                    },
                }),
                axios.get(`${HOTELS_API}/`, { headers }),
            ]);
            const pkgList = Array.isArray(pkgRes.data)
                ? pkgRes.data
                : pkgRes.data?.results || [];
            const hotelList = Array.isArray(hotelRes.data)
                ? hotelRes.data
                : hotelRes.data?.results || [];

            setPackages(pkgList);
            setHotels(hotelList);
        } catch (err) {
            console.error('Failed to load retreat packages:', err);
            setErrorMsg(
                err.response?.data?.detail ||
                    err.response?.data?.error ||
                    'Unable to load retreat packages.'
            );
        } finally {
            setLoading(false);
        }
    }, [token, search, categoryFilter]);

    useEffect(() => {
        fetchPackagesAndHotels();
    }, [fetchPackagesAndHotels]);

    const selectedHotelObj = hotels.find((h) => String(h.id) === String(formData.hotel));
    const availableRoomsForHotel = selectedHotelObj?.room_types || [];
    const selectedRoomObj = availableRoomsForHotel.find(
        (r) => String(r.id) === String(formData.default_room_type)
    );

    const openCreateModal = () => {
        const defaultHotel = hotels[0];
        const defaultRoom = defaultHotel?.room_types?.[0];
        setEditingPkg(null);
        setCurrentStep(1);
        setPropertySearch('');
        setFormData({
            ...INITIAL_FORM,
            hotel: defaultHotel ? String(defaultHotel.id) : '',
            default_room_type: defaultRoom ? String(defaultRoom.id) : '',
        });
        setMealPlans(DEFAULT_MEAL_PLANS);
        setItinerary(DEFAULT_ITINERARY);
        setCoverFile(null);
        setCoverPreview('');
        setGalleryFiles([]);
        setGalleryPreviews([]);
        setExistingGallery([]);
        setErrorMsg(
            hotels.length === 0
                ? 'No partner properties found. Please add a hotel under Hotels first.'
                : ''
        );
        setModalOpen(true);
    };

    const openEditModal = (pkg) => {
        setEditingPkg(pkg);
        setCurrentStep(1);
        setPropertySearch('');
        setFormData({
            hotel: String(pkg.hotel || ''),
            default_room_type: pkg.default_room_type ? String(pkg.default_room_type) : '',
            title: pkg.title || '',
            tagline: pkg.tagline || '',
            description: pkg.description || '',
            category: pkg.category || 'NATURE',
            duration_nights: pkg.duration_nights || 2,
            duration_days: pkg.duration_days || 3,
            base_price: pkg.base_price || '',
            max_guests: pkg.max_guests || 2,
            fr_coins_reward: pkg.fr_coins_reward ?? 100,
            inclusionsText: Array.isArray(pkg.inclusions) ? pkg.inclusions.join(', ') : '',
            exclusionsText: Array.isArray(pkg.exclusions) ? pkg.exclusions.join(', ') : '',
            highlightsText: Array.isArray(pkg.highlights) ? pkg.highlights.join(', ') : '',
            is_featured: Boolean(pkg.is_featured),
            is_active: Boolean(pkg.is_active),
        });
        setMealPlans(
            pkg.meal_plans?.length
                ? pkg.meal_plans.map((m) => ({
                      code: m.code,
                      label: m.label,
                      description: m.description || '',
                      price_per_person_per_night: m.price_per_person_per_night,
                      is_default: Boolean(m.is_default),
                  }))
                : DEFAULT_MEAL_PLANS
        );
        setItinerary(
            pkg.itinerary?.length
                ? pkg.itinerary.map((d) => ({
                      day_number: d.day_number,
                      title: d.title,
                      description: d.description || '',
                      activities: Array.isArray(d.activities) ? d.activities : [],
                  }))
                : DEFAULT_ITINERARY
        );
        setCoverFile(null);
        setCoverPreview(pkg.cover_image_url || '');
        setGalleryFiles([]);
        setGalleryPreviews([]);
        setExistingGallery(Array.isArray(pkg.gallery) ? pkg.gallery : []);
        setErrorMsg('');
        setModalOpen(true);
    };

    const handleSelectProperty = (hotel) => {
        const firstRoom = hotel.room_types?.[0];
        setFormData((prev) => ({
            ...prev,
            hotel: String(hotel.id),
            default_room_type: firstRoom ? String(firstRoom.id) : '',
        }));
    };

    const handleFormChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => {
            const next = { ...prev, [name]: type === 'checkbox' ? checked : value };
            if (name === 'duration_nights') {
                const nights = Math.max(1, Number(value) || 1);
                next.duration_days = nights + 1;
            }
            return next;
        });
    };

    // Multi-Image Handlers
    const handleGalleryFilesChange = (e) => {
        const selected = Array.from(e.target.files || []);
        if (!selected.length) return;
        setGalleryFiles((prev) => [...prev, ...selected]);
        setGalleryPreviews((prev) => [
            ...prev,
            ...selected.map((file) => URL.createObjectURL(file)),
        ]);
    };

    const removePendingGalleryFile = (index) => {
        setGalleryFiles((prev) => prev.filter((_, i) => i !== index));
        setGalleryPreviews((prev) => prev.filter((_, i) => i !== index));
    };

    const handleDeleteExistingGalleryImage = async (imageId) => {
        if (!editingPkg) return;
        try {
            await axios.delete(`${PACKAGES_API}/${editingPkg.id}/gallery/${imageId}/`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setExistingGallery((prev) => prev.filter((img) => img.id !== imageId));
            fetchPackagesAndHotels();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to delete gallery photo.');
        }
    };

    // Meal Plan Helpers
    const updateMealPlan = (index, field, val) => {
        setMealPlans((prev) =>
            prev.map((item, idx) => {
                if (field === 'is_default') {
                    return { ...item, is_default: idx === index };
                }
                return idx === index ? { ...item, [field]: val } : item;
            })
        );
    };

    const addMealPlanRow = () => {
        setMealPlans((prev) => [
            ...prev,
            {
                code: `TIER${prev.length + 1}`,
                label: 'Custom Meal Plan',
                description: '',
                price_per_person_per_night: 1000,
                is_default: prev.length === 0,
            },
        ]);
    };

    const removeMealPlanRow = (index) => {
        setMealPlans((prev) => prev.filter((_, idx) => idx !== index));
    };

    // Itinerary Helpers
    const updateItineraryDay = (index, field, val) => {
        setItinerary((prev) =>
            prev.map((day, idx) => {
                if (idx !== index) return day;
                if (field === 'activitiesText') {
                    return {
                        ...day,
                        activities: val
                            .split(',')
                            .map((a) => a.trim())
                            .filter(Boolean),
                    };
                }
                return { ...day, [field]: val };
            })
        );
    };

    const addItineraryDay = () => {
        setItinerary((prev) => [
            ...prev,
            {
                day_number: prev.length + 1,
                title: `Day ${prev.length + 1} Experience`,
                description: '',
                activities: [],
            },
        ]);
    };

    const removeItineraryDay = (index) => {
        setItinerary((prev) =>
            prev
                .filter((_, idx) => idx !== index)
                .map((d, i) => ({ ...d, day_number: i + 1 }))
        );
    };

    // Step Validation
    const goToStep = (targetStep) => {
        setErrorMsg('');
        if (targetStep > 1 && !formData.hotel) {
            setErrorMsg('Step 1: Please select a host property before continuing.');
            setCurrentStep(1);
            return;
        }
        if (targetStep > 2 && (!formData.title.trim() || !formData.base_price)) {
            setErrorMsg('Step 2: Package title and base price are required.');
            setCurrentStep(2);
            return;
        }
        setCurrentStep(targetStep);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');

        if (!formData.hotel) {
            setErrorMsg('Please select a host property in Step 1.');
            setCurrentStep(1);
            return;
        }
        if (!formData.title.trim() || !formData.base_price) {
            setErrorMsg('Package title and base price are required in Step 2.');
            setCurrentStep(2);
            return;
        }

        setSaving(true);
        try {
            const payload = new FormData();
            payload.append('hotel', String(formData.hotel));
            if (formData.default_room_type) {
                payload.append('default_room_type', String(formData.default_room_type));
            }
            payload.append('title', formData.title.trim());
            payload.append('tagline', formData.tagline.trim());
            payload.append('description', formData.description.trim());
            payload.append('category', formData.category);
            payload.append('duration_nights', String(formData.duration_nights));
            payload.append('duration_days', String(formData.duration_days));
            payload.append('base_price', String(formData.base_price));
            payload.append('max_guests', String(formData.max_guests));
            payload.append('fr_coins_reward', String(formData.fr_coins_reward || 0));
            payload.append('is_featured', formData.is_featured ? 'true' : 'false');
            payload.append('is_active', formData.is_active ? 'true' : 'false');

            const splitCsv = (txt) =>
                txt
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);

            payload.append('inclusions', JSON.stringify(splitCsv(formData.inclusionsText)));
            payload.append('exclusions', JSON.stringify(splitCsv(formData.exclusionsText)));
            payload.append('highlights', JSON.stringify(splitCsv(formData.highlightsText)));
            payload.append('meal_plans', JSON.stringify(mealPlans));
            payload.append('itinerary', JSON.stringify(itinerary));

            if (coverFile) {
                payload.append('cover_image', coverFile);
            }
            galleryFiles.forEach((file) => {
                payload.append('gallery_images', file);
            });

            const headers = {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'multipart/form-data',
            };

            if (editingPkg) {
                await axios.patch(`${PACKAGES_API}/${editingPkg.id}/`, payload, { headers });
                showToast('Retreat package updated.');
            } else {
                await axios.post(`${PACKAGES_API}/`, payload, { headers });
                showToast('New retreat package published.');
            }

            setModalOpen(false);
            fetchPackagesAndHotels();
        } catch (err) {
            const data = err.response?.data;
            if (typeof data === 'string') setErrorMsg(data);
            else if (data?.error) setErrorMsg(data.error);
            else if (data && typeof data === 'object') {
                setErrorMsg(
                    Object.entries(data)
                        .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
                        .join(' | ')
                );
            } else {
                setErrorMsg('Failed to save retreat package.');
            }
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (pkg) => {
        if (!window.confirm(`Delete retreat package "${pkg.title}" permanently?`)) return;
        try {
            await axios.delete(`${PACKAGES_API}/${pkg.id}/`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            showToast(`Deleted "${pkg.title}".`);
            fetchPackagesAndHotels();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to delete retreat package.');
        }
    };

    const visiblePackages = packages.filter((p) => {
        if (statusFilter === 'ACTIVE') return p.is_active;
        if (statusFilter === 'DRAFT') return !p.is_active;
        if (statusFilter === 'FEATURED') return p.is_featured;
        return true;
    });

    const filteredModalHotels = hotels.filter(
        (h) =>
            h.name.toLowerCase().includes(propertySearch.toLowerCase()) ||
            h.location.toLowerCase().includes(propertySearch.toLowerCase())
    );

    const activeCount = packages.filter((p) => p.is_active).length;
    const featuredCount = packages.filter((p) => p.is_featured).length;
    const avgPrice = packages.length
        ? Math.round(
              packages.reduce((sum, p) => sum + Number(p.base_price || 0), 0) / packages.length
          )
        : 0;

    return (
        <div className="p-8 max-w-7xl w-full mx-auto space-y-6">
            {toastMsg && (
                <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[13px] font-medium flex justify-between">
                    <span>{toastMsg}</span>
                    <button
                        type="button"
                        onClick={() => setToastMsg('')}
                        className="font-bold cursor-pointer"
                    >
                        ×
                    </button>
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-[#4a1516] tracking-tight">
                        Retreat Packages &amp; Meal Tiers
                    </h1>
                    <p className="text-[13px] text-gray-500 mt-1">
                        Curate multi-day retreat experiences, link partner stays, configure EP/CP/MAP/AP meal tiers, and upload galleries.
                    </p>
                </div>

                {canCreate && (
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="px-4 py-2.5 bg-[#5a1c1d] hover:bg-[#421314] text-white text-[13px] font-semibold rounded-xl shadow-xs transition cursor-pointer self-start"
                    >
                        + Create Package
                    </button>
                )}
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        Total Packages
                    </p>
                    <p className="text-2xl font-bold text-gray-900 mt-1.5">{packages.length}</p>
                    <p className="text-[12px] text-gray-500 mt-1">{activeCount} live on storefront</p>
                </div>

                <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        Featured Retreats
                    </p>
                    <p className="text-2xl font-bold text-amber-700 mt-1.5">{featuredCount}</p>
                    <p className="text-[12px] text-gray-500 mt-1">Highlighted on homepage</p>
                </div>

                <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        Avg. Base Package
                    </p>
                    <p className="text-2xl font-bold text-[#5a1c1d] mt-1.5">
                        ₹{avgPrice.toLocaleString('en-IN')}
                    </p>
                    <p className="text-[12px] text-gray-500 mt-1">Before meal-tier upgrades</p>
                </div>

                <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        Partner Properties
                    </p>
                    <p className="text-2xl font-bold text-emerald-700 mt-1.5">{hotels.length}</p>
                    <p className="text-[12px] text-gray-500 mt-1">Available host hotels</p>
                </div>
            </div>

            {/* Search & Filters */}
            <div className="bg-white border border-[#e8ded9] rounded-2xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 flex-1">
                    <input
                        type="text"
                        placeholder="Search packages or host hotels..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full sm:w-72 px-3.5 py-2 text-[13px] bg-[#faf7f5] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                    />

                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="px-3 py-2 text-[12px] bg-white border border-[#e6dcd8] rounded-xl"
                    >
                        <option value="ALL">All Categories</option>
                        <option value="NATURE">Nature &amp; Hill Escape</option>
                        <option value="WELLNESS">Wellness &amp; Ayurveda</option>
                        <option value="ADVENTURE">Adventure &amp; Trekking</option>
                        <option value="CORPORATE">Corporate Offsite</option>
                        <option value="HONEYMOON">Couple &amp; Honeymoon</option>
                    </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {[
                        { key: 'ALL', label: 'All' },
                        { key: 'ACTIVE', label: 'Active' },
                        { key: 'FEATURED', label: 'Featured' },
                        { key: 'DRAFT', label: 'Hidden' },
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setStatusFilter(tab.key)}
                            className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold transition cursor-pointer ${
                                statusFilter === tab.key
                                    ? 'bg-[#5a1c1d] text-white'
                                    : 'bg-[#f7f2ef] text-gray-600 hover:bg-[#eee5e0]'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Packages Grid */}
            {loading ? (
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-12 text-center text-[13px] text-gray-500">
                    Loading retreat packages...
                </div>
            ) : visiblePackages.length === 0 ? (
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-12 text-center">
                    <h3 className="text-base font-bold text-gray-900">No retreat packages found</h3>
                    <p className="text-[13px] text-gray-500 mt-1">
                        Click &ldquo;+ Create Package&rdquo; to publish your first curated retreat.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {visiblePackages.map((pkg) => {
                        const overviewPath = isStaffPortal
                            ? `/staff/packages/${pkg.slug || pkg.id}`
                            : `/retreats/${pkg.slug || pkg.id}`;

                        return (
                            <div
                                key={pkg.id}
                                onClick={() => navigate(overviewPath)}
                                className="bg-white border border-[#e8ded9] hover:border-[#5a1c1d] rounded-2xl overflow-hidden flex flex-col justify-between shadow-2xs transition cursor-pointer"
                            >
                                <div>
                                    <div className="h-44 bg-[#f4e6e6] relative overflow-hidden">
                                        {pkg.cover_image_url ? (
                                            <img
                                                src={pkg.cover_image_url}
                                                alt={pkg.title}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-[#5a1c1d]/50 text-xs font-bold">
                                                {pkg.category_label}
                                            </div>
                                        )}

                                        <div className="absolute top-3 left-3 flex items-center gap-1.5">
                                            <span
                                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                                    pkg.is_active
                                                        ? 'bg-emerald-600 text-white'
                                                        : 'bg-gray-700 text-white'
                                                }`}
                                            >
                                                {pkg.is_active ? 'LIVE' : 'HIDDEN'}
                                            </span>
                                            {pkg.is_featured && (
                                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white">
                                                    FEATURED
                                                </span>
                                            )}
                                        </div>

                                        {pkg.gallery?.length > 0 && (
                                            <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-semibold">
                                                +{pkg.gallery.length} photos
                                            </span>
                                        )}

                                        <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/75 text-white text-[11px] font-bold">
                                            {pkg.duration_nights}N / {pkg.duration_days}D
                                        </span>
                                        <span className="absolute bottom-3 right-3 px-3 py-1 rounded-lg bg-[#5a1c1d] text-white text-[12px] font-bold">
                                            ₹{Number(pkg.base_price).toLocaleString('en-IN')}
                                        </span>
                                    </div>

                                    <div className="p-5">
                                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#5a1c1d]">
                                            {pkg.hotel_name} • {pkg.hotel_location}
                                        </p>
                                        <h3 className="text-[16px] font-bold text-gray-900 mt-1 leading-snug">
                                            {pkg.title}
                                        </h3>
                                        {pkg.room_type_name && (
                                            <p className="text-[11px] text-gray-500 mt-0.5">
                                                Stay:{' '}
                                                <span className="font-semibold text-gray-700">
                                                    {pkg.room_type_name}
                                                </span>
                                            </p>
                                        )}

                                        <div className="mt-3.5 pt-3 border-t border-[#f0e8e4]">
                                            <p className="text-[10px] font-bold uppercase text-gray-400 mb-1.5">
                                                Meal Plans ({pkg.meal_plans?.length || 0})
                                            </p>
                                            <div className="flex flex-wrap gap-1.5">
                                                {(pkg.meal_plans || []).map((mp) => (
                                                    <span
                                                        key={mp.code}
                                                        className="px-2 py-0.5 rounded-md bg-[#faf7f5] border border-[#ece3df] text-[11px] font-semibold text-gray-700"
                                                    >
                                                        {mp.code} (+₹{Number(mp.price_per_person_per_night)})
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="mt-3 flex items-center justify-between text-[11px] text-gray-500">
                                            <span>{pkg.itinerary?.length || 0}-Day Itinerary</span>
                                            <span className="font-bold text-amber-700">
                                                +{pkg.fr_coins_reward} FR Coins
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Actions Footer */}
                                <div
                                    onClick={(e) => e.stopPropagation()}
                                    className="px-5 py-3 bg-[#fdfbf9] border-t border-[#ece3df] flex items-center justify-between gap-2"
                                >
                                    <button
                                        type="button"
                                        onClick={() => navigate(overviewPath)}
                                        className="text-[12px] font-semibold text-[#5a1c1d] hover:underline cursor-pointer"
                                    >
                                        View Overview →
                                    </button>

                                    {(canEdit || canDelete) && (
                                        <div className="flex items-center gap-2">
                                            {canEdit && (
                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(pkg)}
                                                    className="px-3.5 py-1.5 rounded-lg text-[12px] font-semibold bg-[#f4e6e6] hover:bg-[#ebd5d5] text-[#5a1c1d] cursor-pointer"
                                                >
                                                    Edit Package
                                                </button>
                                            )}
                                            {canDelete && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(pkg)}
                                                    className="px-3 py-1.5 rounded-lg text-[12px] font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                                                >
                                                    Delete
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* 5-Step Create / Edit Package Wizard Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
                    <div className="bg-white border border-[#e8ded9] rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
                        {/* Modal Top Header & 5-Step Progress Bar */}
                        <div className="px-6 pt-5 pb-3 border-b border-[#ece3df] sticky top-0 bg-white z-10">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h2 className="text-lg font-bold text-[#4a1516]">
                                        {editingPkg ? `Edit ${editingPkg.title}` : 'Create Retreat Package'}
                                    </h2>
                                    <p className="text-[12px] text-gray-500">
                                        Step {currentStep} of 5 —{' '}
                                        {STEPS.find((s) => s.num === currentStep)?.label}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="text-gray-400 hover:text-gray-700 text-2xl font-bold cursor-pointer leading-none"
                                >
                                    ×
                                </button>
                            </div>

                            {/* 5 Step Pills */}
                            <div className="grid grid-cols-5 gap-2">
                                {STEPS.map((st) => {
                                    const active = currentStep === st.num;
                                    const completed = currentStep > st.num;
                                    return (
                                        <button
                                            key={st.num}
                                            type="button"
                                            onClick={() => goToStep(st.num)}
                                            className={`py-2 px-2.5 rounded-xl text-[11px] font-bold text-left transition border cursor-pointer truncate ${
                                                active
                                                    ? 'bg-[#5a1c1d] text-white border-[#5a1c1d]'
                                                    : completed
                                                    ? 'bg-[#f4e6e6] text-[#5a1c1d] border-[#e2c7c7]'
                                                    : 'bg-[#faf7f5] text-gray-500 border-[#ece3df]'
                                            }`}
                                        >
                                            {st.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-5">
                            {errorMsg && (
                                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12px] font-medium">
                                    {errorMsg}
                                </div>
                            )}

                            {/* STEP 1: HOST PROPERTY & ROOM CATEGORY SELECTION */}
                            {currentStep === 1 && (
                                <div className="space-y-5">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div>
                                            <h3 className="text-base font-bold text-[#4a1516]">
                                                Select Stay Options
                                            </h3>
                                            <p className="text-[12px] text-gray-500">
                                                Choose a partner property below, then link the primary room category for this retreat.
                                            </p>
                                        </div>

                                        <input
                                            type="text"
                                            placeholder="Search properties..."
                                            value={propertySearch}
                                            onChange={(e) => setPropertySearch(e.target.value)}
                                            className="w-full sm:w-64 px-3.5 py-2 text-[12px] bg-[#faf7f5] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {filteredModalHotels.map((hotel) => {
                                            const isSelected =
                                                String(formData.hotel) === String(hotel.id);
                                            return (
                                                <div
                                                    key={hotel.id}
                                                    onClick={() => handleSelectProperty(hotel)}
                                                    className={`rounded-2xl border-2 overflow-hidden transition cursor-pointer flex flex-col justify-between ${
                                                        isSelected
                                                            ? 'border-[#5a1c1d] bg-[#fdf7f7] shadow-sm'
                                                            : 'border-[#e8ded9] bg-white hover:border-[#b98a8b]'
                                                    }`}
                                                >
                                                    <div>
                                                        <div className="h-36 bg-[#f4e6e6] relative">
                                                            {hotel.cover_image_url ? (
                                                                <img
                                                                    src={hotel.cover_image_url}
                                                                    alt={hotel.name}
                                                                    className="w-full h-full object-cover"
                                                                />
                                                            ) : (
                                                                <div className="w-full h-full flex items-center justify-center text-xs text-[#5a1c1d]/50 font-semibold">
                                                                    {hotel.name}
                                                                </div>
                                                            )}

                                                            <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-lg bg-black/70 text-white text-[10px] font-semibold">
                                                                {hotel.location}
                                                            </span>

                                                            {isSelected && (
                                                                <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-[#5a1c1d] text-white text-[10px] font-bold">
                                                                    ✓ Selected
                                                                </span>
                                                            )}
                                                        </div>

                                                        <div className="p-4">
                                                            <div className="flex items-center justify-between">
                                                                <h4 className="text-[15px] font-bold text-gray-900">
                                                                    {hotel.name}
                                                                </h4>
                                                                <span className="text-[11px] font-bold text-amber-600">
                                                                    {'★'.repeat(hotel.star_rating || 4)}
                                                                </span>
                                                            </div>
                                                            <p className="text-[12px] text-gray-500 mt-1 line-clamp-2">
                                                                {hotel.tagline ||
                                                                    hotel.description ||
                                                                    'Boutique retreat property'}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="px-4 py-2.5 bg-[#faf7f5] border-t border-[#ece3df] flex items-center justify-between text-[11px]">
                                                        <span className="text-gray-500">
                                                            {hotel.total_room_types || 0} Room Types •{' '}
                                                            {hotel.available_today || 0} Open Today
                                                        </span>
                                                        <span className="font-bold text-[#5a1c1d]">
                                                            {isSelected ? 'Selected' : 'Select Property'}
                                                        </span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {selectedHotelObj && (
                                        <div className="pt-4 border-t border-[#ece3df] space-y-3">
                                            <div className="flex items-center justify-between">
                                                <h4 className="text-[14px] font-bold text-[#4a1516]">
                                                    Available Room Categories at {selectedHotelObj.name}
                                                </h4>
                                                <span className="text-[11px] text-gray-500">
                                                    Click a room category to link to package
                                                </span>
                                            </div>

                                            {availableRoomsForHotel.length === 0 ? (
                                                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-[12px] text-amber-800">
                                                    This property has no room categories added yet. You can still continue to Step 2 or ask the Hotel Staff manager to add room types.
                                                </div>
                                            ) : (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                                    {availableRoomsForHotel.map((rt) => {
                                                        const roomSelected =
                                                            String(formData.default_room_type) ===
                                                            String(rt.id);
                                                        return (
                                                            <div
                                                                key={rt.id}
                                                                onClick={() =>
                                                                    setFormData((p) => ({
                                                                        ...p,
                                                                        default_room_type: String(
                                                                            rt.id
                                                                        ),
                                                                    }))
                                                                }
                                                                className={`p-4 rounded-xl border-2 transition cursor-pointer flex flex-col justify-between ${
                                                                    roomSelected
                                                                        ? 'border-[#5a1c1d] bg-[#fdf6f6]'
                                                                        : 'border-[#ece3df] bg-[#faf7f5] hover:border-[#caa3a4]'
                                                                }`}
                                                            >
                                                                <div>
                                                                    <div className="flex items-start justify-between gap-2">
                                                                        <p className="text-[14px] font-bold text-gray-900">
                                                                            {rt.name}
                                                                        </p>
                                                                        <span className="text-[12px] font-bold text-[#5a1c1d] shrink-0">
                                                                            ₹
                                                                            {Number(
                                                                                rt.base_price
                                                                            ).toLocaleString('en-IN')}
                                                                            /nt
                                                                        </span>
                                                                    </div>
                                                                    <p className="text-[11px] text-gray-500 mt-1">
                                                                        {rt.bed_type} • Max{' '}
                                                                        {rt.max_adults} Adults •{' '}
                                                                        {rt.available_today} open
                                                                    </p>
                                                                </div>

                                                                <div className="mt-3 pt-2 border-t border-[#e8ded9] flex items-center justify-between">
                                                                    <span className="text-[10px] font-bold uppercase text-gray-400">
                                                                        {rt.room_category}
                                                                    </span>
                                                                    <span
                                                                        className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold ${
                                                                            roomSelected
                                                                                ? 'bg-[#5a1c1d] text-white'
                                                                                : 'bg-white text-[#5a1c1d] border border-[#e6dcd8]'
                                                                        }`}
                                                                    >
                                                                        {roomSelected
                                                                            ? '✓ Linked'
                                                                            : 'Link to Package'}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* STEP 2: PACKAGE DETAILS & MULTI-IMAGE UPLOAD */}
                            {currentStep === 2 && (
                                <div className="space-y-4">
                                    <div className="p-3 rounded-xl bg-[#faf7f5] border border-[#ece3df] flex items-center justify-between text-[12px]">
                                        <span>
                                            Host Stay:{' '}
                                            <strong className="text-[#5a1c1d]">
                                                {selectedHotelObj?.name}
                                            </strong>
                                            {selectedRoomObj && ` • ${selectedRoomObj.name}`}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setCurrentStep(1)}
                                            className="text-[#5a1c1d] font-semibold hover:underline cursor-pointer"
                                        >
                                            Change Stay
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div className="sm:col-span-2">
                                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                                Package Title *
                                            </label>
                                            <input
                                                type="text"
                                                name="title"
                                                required
                                                placeholder="e.g., Munnar Mist & Tea Estate 3-Day Escape"
                                                value={formData.title}
                                                onChange={handleFormChange}
                                                className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                                Retreat Category
                                            </label>
                                            <select
                                                name="category"
                                                value={formData.category}
                                                onChange={handleFormChange}
                                                className="w-full px-3.5 py-2 text-[13px] bg-white border border-[#e6dcd8] rounded-xl"
                                            >
                                                <option value="NATURE">Nature &amp; Hill Escape</option>
                                                <option value="WELLNESS">Wellness &amp; Ayurveda</option>
                                                <option value="ADVENTURE">Adventure &amp; Trekking</option>
                                                <option value="CORPORATE">Corporate Offsite</option>
                                                <option value="HONEYMOON">Couple &amp; Honeymoon</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                            Tagline
                                        </label>
                                        <input
                                            type="text"
                                            name="tagline"
                                            value={formData.tagline}
                                            onChange={handleFormChange}
                                            className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                            Overview Description
                                        </label>
                                        <textarea
                                            name="description"
                                            rows="2"
                                            value={formData.description}
                                            onChange={handleFormChange}
                                            className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-bold text-gray-600 mb-1">
                                                Nights *
                                            </label>
                                            <input
                                                type="number"
                                                name="duration_nights"
                                                min="1"
                                                value={formData.duration_nights}
                                                onChange={handleFormChange}
                                                className="w-full px-3 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-bold text-gray-600 mb-1">
                                                Days *
                                            </label>
                                            <input
                                                type="number"
                                                name="duration_days"
                                                min="1"
                                                value={formData.duration_days}
                                                onChange={handleFormChange}
                                                className="w-full px-3 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-bold text-gray-600 mb-1">
                                                Base Price (₹) *
                                            </label>
                                            <input
                                                type="number"
                                                name="base_price"
                                                min="0"
                                                step="0.01"
                                                required
                                                placeholder="11499"
                                                value={formData.base_price}
                                                onChange={handleFormChange}
                                                className="w-full px-3 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-bold text-gray-600 mb-1">
                                                Max Guests
                                            </label>
                                            <input
                                                type="number"
                                                name="max_guests"
                                                min="1"
                                                value={formData.max_guests}
                                                onChange={handleFormChange}
                                                className="w-full px-3 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-bold text-gray-600 mb-1">
                                                FR Coins Earned
                                            </label>
                                            <input
                                                type="number"
                                                name="fr_coins_reward"
                                                min="0"
                                                value={formData.fr_coins_reward}
                                                onChange={handleFormChange}
                                                className="w-full px-3 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                                Inclusions (comma-separated)
                                            </label>
                                            <input
                                                type="text"
                                                name="inclusionsText"
                                                value={formData.inclusionsText}
                                                onChange={handleFormChange}
                                                className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                                Exclusions (comma-separated)
                                            </label>
                                            <input
                                                type="text"
                                                name="exclusionsText"
                                                value={formData.exclusionsText}
                                                onChange={handleFormChange}
                                                className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#f0e8e4]">
                                        <div>
                                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                                Primary Cover Image
                                            </label>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={(e) => {
                                                    const f = e.target.files?.[0];
                                                    if (f) {
                                                        setCoverFile(f);
                                                        setCoverPreview(URL.createObjectURL(f));
                                                    }
                                                }}
                                                className="text-[12px] text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[12px] file:font-semibold file:bg-[#f4e6e6] file:text-[#5a1c1d] cursor-pointer"
                                            />
                                            {coverPreview && (
                                                <img
                                                    src={coverPreview}
                                                    alt="Cover preview"
                                                    className="mt-2.5 h-24 w-40 object-cover rounded-xl border border-[#e6dcd8]"
                                                />
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                                Gallery Images (Select Multiple Photos)
                                            </label>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                multiple
                                                onChange={handleGalleryFilesChange}
                                                className="text-[12px] text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[12px] file:font-semibold file:bg-[#f4e6e6] file:text-[#5a1c1d] cursor-pointer"
                                            />

                                            {existingGallery.length > 0 && (
                                                <div className="mt-2.5">
                                                    <p className="text-[10px] font-bold uppercase text-gray-400 mb-1">
                                                        Saved Photos ({existingGallery.length})
                                                    </p>
                                                    <div className="flex flex-wrap gap-2">
                                                        {existingGallery.map((img) => (
                                                            <div
                                                                key={img.id}
                                                                className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#e6dcd8]"
                                                            >
                                                                <img
                                                                    src={img.image_url}
                                                                    alt="Saved"
                                                                    className="w-full h-full object-cover"
                                                                />
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleDeleteExistingGalleryImage(
                                                                            img.id
                                                                        )
                                                                    }
                                                                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white text-[10px] flex items-center justify-center cursor-pointer"
                                                                >
                                                                    ×
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {galleryPreviews.length > 0 && (
                                                <div className="mt-2.5">
                                                    <p className="text-[10px] font-bold uppercase text-gray-400 mb-1">
                                                        Selected to Upload ({galleryPreviews.length})
                                                    </p>
                                                    <div className="flex flex-wrap gap-2">
                                                        {galleryPreviews.map((url, idx) => (
                                                            <div
                                                                key={idx}
                                                                className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#5a1c1d]"
                                                            >
                                                                <img
                                                                    src={url}
                                                                    alt={`New ${idx + 1}`}
                                                                    className="w-full h-full object-cover"
                                                                />
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        removePendingGalleryFile(idx)
                                                                    }
                                                                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white text-[10px] flex items-center justify-center cursor-pointer"
                                                                >
                                                                    ×
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-6 pt-1">
                                        <label className="flex items-center gap-2 text-[13px] font-medium text-gray-700 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                name="is_active"
                                                checked={formData.is_active}
                                                onChange={handleFormChange}
                                                className="accent-[#5a1c1d]"
                                            />
                                            <span>Active on storefront</span>
                                        </label>
                                        <label className="flex items-center gap-2 text-[13px] font-medium text-gray-700 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                name="is_featured"
                                                checked={formData.is_featured}
                                                onChange={handleFormChange}
                                                className="accent-[#5a1c1d]"
                                            />
                                            <span>Feature on homepage</span>
                                        </label>
                                    </div>
                                </div>
                            )}

                            {/* STEP 3: MEAL PLANS */}
                            {currentStep === 3 && (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="text-[14px] font-bold text-[#4a1516]">
                                                Meal-Plan Tiers &amp; Per-Night Surcharges
                                            </h3>
                                            <p className="text-[12px] text-gray-500">
                                                Guests pick their preferred meal tier during checkout.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={addMealPlanRow}
                                            className="px-3 py-1.5 rounded-lg bg-[#f4e6e6] text-[#5a1c1d] text-[12px] font-semibold cursor-pointer"
                                        >
                                            + Add Tier
                                        </button>
                                    </div>

                                    <div className="space-y-3">
                                        {mealPlans.map((mp, idx) => (
                                            <div
                                                key={idx}
                                                className="p-4 rounded-xl bg-[#faf7f5] border border-[#ece3df] space-y-3"
                                            >
                                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                                    <div>
                                                        <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                                                            Plan Code
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={mp.code}
                                                            onChange={(e) =>
                                                                updateMealPlan(idx, 'code', e.target.value)
                                                            }
                                                            className="w-full px-3 py-1.5 text-[12px] bg-white border border-[#e6dcd8] rounded-lg"
                                                        />
                                                    </div>
                                                    <div className="sm:col-span-2">
                                                        <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                                                            Display Label
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={mp.label}
                                                            onChange={(e) =>
                                                                updateMealPlan(idx, 'label', e.target.value)
                                                            }
                                                            className="w-full px-3 py-1.5 text-[12px] bg-white border border-[#e6dcd8] rounded-lg"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                                                            ₹ / Guest / Night
                                                        </label>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={mp.price_per_person_per_night}
                                                            onChange={(e) =>
                                                                updateMealPlan(
                                                                    idx,
                                                                    'price_per_person_per_night',
                                                                    e.target.value
                                                                )
                                                            }
                                                            className="w-full px-3 py-1.5 text-[12px] bg-white border border-[#e6dcd8] rounded-lg"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between gap-3">
                                                    <input
                                                        type="text"
                                                        placeholder="Short meal description..."
                                                        value={mp.description}
                                                        onChange={(e) =>
                                                            updateMealPlan(idx, 'description', e.target.value)
                                                        }
                                                        className="flex-1 px-3 py-1.5 text-[12px] bg-white border border-[#e6dcd8] rounded-lg"
                                                    />
                                                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-700 cursor-pointer">
                                                        <input
                                                            type="radio"
                                                            name="defaultMealPlan"
                                                            checked={mp.is_default}
                                                            onChange={() =>
                                                                updateMealPlan(idx, 'is_default', true)
                                                            }
                                                            className="accent-[#5a1c1d]"
                                                        />
                                                        <span>Default</span>
                                                    </label>
                                                    {mealPlans.length > 1 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => removeMealPlanRow(idx)}
                                                            className="text-xs font-bold text-red-600 px-2 cursor-pointer"
                                                        >
                                                            Remove
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* STEP 4: DAY-BY-DAY ITINERARY */}
                            {currentStep === 4 && (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="text-[14px] font-bold text-[#4a1516]">
                                                Day-by-Day Retreat Itinerary
                                            </h3>
                                            <p className="text-[12px] text-gray-500">
                                                Outline daily activities and guided sessions shown on the retreat detail page.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={addItineraryDay}
                                            className="px-3 py-1.5 rounded-lg bg-[#f4e6e6] text-[#5a1c1d] text-[12px] font-semibold cursor-pointer"
                                        >
                                            + Add Day
                                        </button>
                                    </div>

                                    <div className="space-y-3">
                                        {itinerary.map((day, idx) => (
                                            <div
                                                key={idx}
                                                className="p-4 rounded-xl bg-[#faf7f5] border border-[#ece3df] space-y-2.5"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span className="px-2.5 py-0.5 rounded-md bg-[#5a1c1d] text-white text-[11px] font-bold">
                                                        Day {day.day_number}
                                                    </span>
                                                    {itinerary.length > 1 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => removeItineraryDay(idx)}
                                                            className="text-xs font-bold text-red-600 cursor-pointer"
                                                        >
                                                            Remove Day
                                                        </button>
                                                    )}
                                                </div>

                                                <input
                                                    type="text"
                                                    placeholder="Day title (e.g., Arrival & Tea Estate Walk)"
                                                    value={day.title}
                                                    onChange={(e) =>
                                                        updateItineraryDay(idx, 'title', e.target.value)
                                                    }
                                                    className="w-full px-3 py-1.5 text-[13px] font-semibold bg-white border border-[#e6dcd8] rounded-lg"
                                                />

                                                <textarea
                                                    rows="2"
                                                    placeholder="Day schedule and experience details..."
                                                    value={day.description}
                                                    onChange={(e) =>
                                                        updateItineraryDay(
                                                            idx,
                                                            'description',
                                                            e.target.value
                                                        )
                                                    }
                                                    className="w-full px-3 py-1.5 text-[12px] bg-white border border-[#e6dcd8] rounded-lg"
                                                />

                                                <input
                                                    type="text"
                                                    placeholder="Activities (comma-separated, e.g., Sunrise Trek, Spa, Bonfire)"
                                                    value={(day.activities || []).join(', ')}
                                                    onChange={(e) =>
                                                        updateItineraryDay(
                                                            idx,
                                                            'activitiesText',
                                                            e.target.value
                                                        )
                                                    }
                                                    className="w-full px-3 py-1.5 text-[12px] bg-white border border-[#e6dcd8] rounded-lg"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* STEP 5: COMPLETE REVIEW BEFORE CONFIRMATION */}
                            {currentStep === 5 && (
                                <div className="space-y-5">
                                    <div className="p-5 rounded-2xl bg-[#faf7f5] border border-[#e8ded9] space-y-4">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#e8ded9] pb-3">
                                            <div>
                                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5a1c1d]">
                                                    {formData.category} • {formData.duration_nights}N /{' '}
                                                    {formData.duration_days}D
                                                </span>
                                                <h3 className="text-lg font-bold text-gray-900">
                                                    {formData.title}
                                                </h3>
                                                <p className="text-[12px] text-gray-500">
                                                    {formData.tagline}
                                                </p>
                                            </div>
                                            <div className="text-left sm:text-right">
                                                <p className="text-xl font-bold text-[#5a1c1d]">
                                                    ₹{Number(formData.base_price || 0).toLocaleString('en-IN')}
                                                </p>
                                                <p className="text-[11px] font-semibold text-amber-700">
                                                    +{formData.fr_coins_reward} FR Coins • Max{' '}
                                                    {formData.max_guests} Guests
                                                </p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12px]">
                                            <div className="p-3.5 rounded-xl bg-white border border-[#ece3df]">
                                                <p className="text-[10px] font-bold uppercase text-gray-400">
                                                    Host Property
                                                </p>
                                                <p className="font-bold text-gray-900 mt-0.5">
                                                    {selectedHotelObj?.name || '—'}
                                                </p>
                                                <p className="text-gray-500">
                                                    {selectedHotelObj?.location}
                                                </p>
                                            </div>
                                            <div className="p-3.5 rounded-xl bg-white border border-[#ece3df]">
                                                <p className="text-[10px] font-bold uppercase text-gray-400">
                                                    Linked Room Category
                                                </p>
                                                <p className="font-bold text-gray-900 mt-0.5">
                                                    {selectedRoomObj?.name || 'Any Available Room'}
                                                </p>
                                                {selectedRoomObj && (
                                                    <p className="text-gray-500">
                                                        Base Room Rate: ₹
                                                        {Number(
                                                            selectedRoomObj.base_price
                                                        ).toLocaleString('en-IN')}
                                                        /night
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div>
                                            <p className="text-[11px] font-bold uppercase text-gray-500 mb-1.5">
                                                Configured Meal Tiers ({mealPlans.length})
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                {mealPlans.map((mp) => (
                                                    <span
                                                        key={mp.code}
                                                        className="px-3 py-1 rounded-lg bg-white border border-[#ece3df] text-[12px] font-semibold text-gray-800"
                                                    >
                                                        {mp.label}: +₹
                                                        {Number(mp.price_per_person_per_night)}/guest/nt
                                                        {mp.is_default ? ' (Default)' : ''}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <p className="text-[11px] font-bold uppercase text-gray-500 mb-1.5">
                                                Itinerary Schedule ({itinerary.length} Days)
                                            </p>
                                            <div className="space-y-1.5 text-[12px]">
                                                {itinerary.map((d) => (
                                                    <div
                                                        key={d.day_number}
                                                        className="p-2.5 rounded-lg bg-white border border-[#ece3df]"
                                                    >
                                                        <strong>Day {d.day_number}:</strong> {d.title}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {(coverPreview ||
                                            existingGallery.length > 0 ||
                                            galleryPreviews.length > 0) && (
                                            <div>
                                                <p className="text-[11px] font-bold uppercase text-gray-500 mb-1.5">
                                                    Package Media (
                                                    {(coverPreview ? 1 : 0) +
                                                        existingGallery.length +
                                                        galleryPreviews.length}{' '}
                                                    Images)
                                                </p>
                                                <div className="flex flex-wrap gap-2">
                                                    {coverPreview && (
                                                        <img
                                                            src={coverPreview}
                                                            alt="Cover"
                                                            className="w-16 h-16 rounded-lg object-cover border-2 border-[#5a1c1d]"
                                                        />
                                                    )}
                                                    {existingGallery.map((img) => (
                                                        <img
                                                            key={img.id}
                                                            src={img.image_url}
                                                            alt="Saved"
                                                            className="w-16 h-16 rounded-lg object-cover border border-[#e6dcd8]"
                                                        />
                                                    ))}
                                                    {galleryPreviews.map((url, idx) => (
                                                        <img
                                                            key={idx}
                                                            src={url}
                                                            alt="New"
                                                            className="w-16 h-16 rounded-lg object-cover border border-[#e6dcd8]"
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Wizard Footer Navigation */}
                            <div className="pt-4 border-t border-[#ece3df] flex items-center justify-between">
                                <div className="flex gap-2">
                                    {currentStep > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => setCurrentStep((s) => s - 1)}
                                            className="px-4 py-2 rounded-xl text-[12px] font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer"
                                        >
                                            ← Back
                                        </button>
                                    )}
                                </div>

                                <div className="flex items-center gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setModalOpen(false)}
                                        className="px-4 py-2 rounded-xl text-[13px] font-semibold text-gray-600 hover:bg-gray-100 cursor-pointer"
                                    >
                                        Cancel
                                    </button>

                                    {currentStep < 5 ? (
                                        <button
                                            type="button"
                                            onClick={() => goToStep(currentStep + 1)}
                                            className="px-5 py-2 rounded-xl text-[13px] font-semibold bg-[#5a1c1d] hover:bg-[#421314] text-white cursor-pointer"
                                        >
                                            Continue to Step {currentStep + 1} →
                                        </button>
                                    ) : (
                                        <button
                                            type="submit"
                                            disabled={saving}
                                            className="px-6 py-2.5 rounded-xl text-[13px] font-semibold bg-[#5a1c1d] hover:bg-[#421314] text-white cursor-pointer disabled:opacity-60"
                                        >
                                            {saving
                                                ? 'Publishing...'
                                                : editingPkg
                                                ? 'Confirm & Save Package'
                                                : 'Publish Travel Package'}
                                        </button>
                                    )}
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminPackages;