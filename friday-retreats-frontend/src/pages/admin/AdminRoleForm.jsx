import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';

const TEMPLATES = [
    {
        key: 'HOTEL_STAFF',
        title: 'Hotel Staff',
        subtitle: 'On-site logistics, guest check-ins, room inventory, and lodging fulfillment.',
        base_role: 'HOTEL_STAFF',
        is_custom: false,
        defaultCodes: [
            'hotel.checkin.view',
            'hotel.checkin.manage',
            'hotel.reservation.modify',
            'hotel.rooms.manage',
            'catalog.packages.view',
            'catalog.amenity.fulfill',
        ],
    },
    {
        key: 'STAFF',
        title: 'Operations / General Staff',
        subtitle: 'Retreat packages, bookings management, hotel staff onboarding, and refunds.',
        base_role: 'STAFF',
        is_custom: false,
        defaultCodes: [
            'hotel.checkin.view',
            'catalog.packages.view',
            'catalog.packages.manage',
            'staff.directory.view',
            'staff.hotel_staff.manage',
            'staff.customers.view',
            'billing.invoices.view',
            'billing.refunds.process',
            'billing.reports.export',
        ],
    },
    {
        key: 'CUSTOM',
        title: 'Custom Role',
        subtitle: 'Configure custom role credentials, customized permissions, and unique scope from scratch.',
        base_role: 'STAFF',
        is_custom: true,
        defaultCodes: [],
    },
];

const AdminRoleForm = () => {
    const { id } = useParams();
    const isEditMode = Boolean(id);
    const navigate = useNavigate();
    const { token } = useSelector((state) => state.auth);

    const [allPermissions, setAllPermissions] = useState([]);
    const [selectedTemplate, setSelectedTemplate] = useState('HOTEL_STAFF');

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [baseRole, setBaseRole] = useState('HOTEL_STAFF');
    const [isCustom, setIsCustom] = useState(false);
    const [selectedPermIds, setSelectedPermIds] = useState([]);

    const [permSearch, setPermSearch] = useState('');
    const [moduleFilter, setModuleFilter] = useState('ALL');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        const initForm = async () => {
            setLoading(true);
            try {
                const permRes = await axios.get('http://127.0.0.1:8000/api/accounts/admin/permissions/', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const perms = permRes.data.permissions || [];
                setAllPermissions(perms);

                if (isEditMode) {
                    const roleRes = await axios.get(
                        `http://127.0.0.1:8000/api/accounts/admin/roles/${id}/`,
                        { headers: { Authorization: `Bearer ${token}` } }
                    );
                    const r = roleRes.data;
                    setName(r.name);
                    setDescription(r.description || '');
                    setBaseRole(r.base_role);
                    setIsCustom(r.is_custom);
                    setSelectedPermIds(r.permission_ids || []);
                } else {
                    // Apply default Hotel Staff preset on Create
                    const preset = TEMPLATES[0];
                    setDescription(preset.subtitle);
                    setBaseRole(preset.base_role);
                    setIsCustom(preset.is_custom);
                    setSelectedPermIds(
                        perms.filter((p) => preset.defaultCodes.includes(p.code)).map((p) => p.id)
                    );
                }
            } catch (err) {
                console.error('Failed to load role form:', err);
                setError('Failed to load role data.');
            } finally {
                setLoading(false);
            }
        };
        initForm();
    }, [id, isEditMode, token]);

    const handleSelectTemplate = (tpl) => {
        setSelectedTemplate(tpl.key);
        setBaseRole(tpl.base_role);
        setIsCustom(tpl.is_custom);
        if (!name.trim()) {
            setDescription(tpl.subtitle);
        }
        const matchedIds = allPermissions
            .filter((p) => tpl.defaultCodes.includes(p.code))
            .map((p) => p.id);
        setSelectedPermIds(matchedIds);
    };

    const togglePermission = (permId) => {
        setSelectedPermIds((prev) =>
            prev.includes(permId) ? prev.filter((item) => item !== permId) : [...prev, permId]
        );
    };

    const filteredPermissions = allPermissions.filter((p) => {
        const matchesModule = moduleFilter === 'ALL' || p.module === moduleFilter;
        const matchesQuery =
            p.name.toLowerCase().includes(permSearch.toLowerCase()) ||
            p.code.toLowerCase().includes(permSearch.toLowerCase());
        return matchesModule && matchesQuery;
    });

    const handleSelectAllFiltered = () => {
        const filteredIds = filteredPermissions.map((p) => p.id);
        const allSelected = filteredIds.every((pid) => selectedPermIds.includes(pid));
        if (allSelected) {
            setSelectedPermIds((prev) => prev.filter((pid) => !filteredIds.includes(pid)));
        } else {
            setSelectedPermIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
        }
    };

    // Group filtered permissions by module
    const groupedModules = filteredPermissions.reduce((acc, perm) => {
        if (!acc[perm.module]) {
            acc[perm.module] = {
                key: perm.module,
                label: perm.module_label,
                items: [],
            };
        }
        acc[perm.module].items.push(perm);
        return acc;
    }, {});

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        if (!name.trim()) {
            return setError('Role name is required.');
        }

        setSaving(true);
        const payload = {
            name: name.trim(),
            description: description.trim(),
            base_role: baseRole,
            is_custom: isCustom,
            permission_ids: selectedPermIds,
        };

        try {
            if (isEditMode) {
                await axios.patch(
                    `http://127.0.0.1:8000/api/accounts/admin/roles/${id}/`,
                    payload,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
            } else {
                await axios.post('http://127.0.0.1:8000/api/accounts/admin/roles/', payload, {
                    headers: { Authorization: `Bearer ${token}` },
                });
            }
            navigate('/admin/roles');
        } catch (err) {
            const detail = err.response?.data;
            setError(
                detail?.name?.[0] || detail?.error || 'Failed to save role.'
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
                Loading role configuration...
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col">
            {/* Top Bar */}
            <header className="h-16 bg-white border-b border-gray-100 px-8 flex items-center justify-between">
                <h2 className="text-[16px] font-bold text-[#5a1c1d]">Friday Retreats Admin</h2>
                <div className="text-[12px] text-gray-400">
                    {isEditMode ? 'Edit Role' : 'Create New Role'}
                </div>
            </header>

            <main className="p-8 max-w-5xl w-full mx-auto">
                {/* Breadcrumb */}
                <div className="text-[12px] text-gray-400 mb-3 flex items-center gap-2">
                    <Link to="/admin/roles" className="hover:text-[#5a1c1d]">
                        Roles &amp; Permissions
                    </Link>
                    <span>&rsaquo;</span>
                    <span className="text-gray-800 font-medium">
                        {isEditMode ? name : 'Create New Role'}
                    </span>
                </div>

                {/* Title */}
                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                        {isEditMode ? `Edit Role: ${name}` : 'Create Role'}
                    </h1>
                    <p className="text-[12px] text-gray-500 mt-0.5">
                        Configure role specifications and assign granular module permissions.
                    </p>
                </div>

                {error && (
                    <div className="p-3.5 mb-5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* 1. Choose a Role Template (Create Mode Only) */}
                    {!isEditMode && (
                        <div className="bg-white rounded-2xl border border-[#ece6e2] p-6 shadow-xs">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h3 className="text-sm font-bold text-gray-900">
                                        1. Choose a Role Template
                                    </h3>
                                    <p className="text-[11px] text-gray-400">
                                        Select a quick-start archetype to pre-check permissions, or build from scratch.
                                    </p>
                                </div>
                                <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full bg-[#fdf2f2] text-[#9e2a2b]">
                                    Presets Available
                                </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {TEMPLATES.map((tpl) => {
                                    const active = selectedTemplate === tpl.key;
                                    return (
                                        <button
                                            key={tpl.key}
                                            type="button"
                                            onClick={() => handleSelectTemplate(tpl)}
                                            className={`text-left p-4 rounded-xl border transition cursor-pointer ${
                                                active
                                                    ? 'border-[#5a1c1d] bg-[#fdf8f8] ring-1 ring-[#5a1c1d]'
                                                    : 'border-gray-200 hover:border-gray-300 bg-white'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-xs font-bold text-gray-900">
                                                    {tpl.title}
                                                </span>
                                                <span
                                                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                                        active
                                                            ? 'border-[#5a1c1d] bg-[#5a1c1d]'
                                                            : 'border-gray-300'
                                                    }`}
                                                >
                                                    {active && (
                                                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                                    )}
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-gray-500 leading-relaxed">
                                                {tpl.subtitle}
                                            </p>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* 2. Role Specifications */}
                    <div className="bg-white rounded-2xl border border-[#ece6e2] p-6 shadow-xs space-y-4">
                        <h3 className="text-sm font-bold text-gray-900">
                            {isEditMode ? '1. Role Specifications' : '2. Role Specifications'}
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[11px] font-bold tracking-wider uppercase text-gray-500 mb-1.5">
                                    Role Name *
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g., Finance & Refund Officer"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full px-3.5 py-2.5 text-[13px] border border-gray-200 rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold tracking-wider uppercase text-gray-500 mb-1.5">
                                    Portal Base Access
                                </label>
                                <select
                                    value={baseRole}
                                    onChange={(e) => setBaseRole(e.target.value)}
                                    className="w-full px-3.5 py-2.5 text-[13px] border border-gray-200 rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                >
                                    <option value="STAFF">Operations Staff Portal (/staff/*)</option>
                                    <option value="HOTEL_STAFF">Hotel Staff Portal (/hotel/*)</option>
                                    <option value="ADMIN">Admin Portal (/admin/*)</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold tracking-wider uppercase text-gray-500 mb-1.5">
                                Description
                            </label>
                            <textarea
                                rows="2"
                                placeholder="Describe what this role is responsible for..."
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="w-full px-3.5 py-2.5 text-[13px] border border-gray-200 rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <button
                                type="button"
                                onClick={() => setIsCustom(false)}
                                className={`text-left p-3.5 rounded-xl border cursor-pointer ${
                                    !isCustom
                                        ? 'border-[#5a1c1d] bg-[#fdf8f8]'
                                        : 'border-gray-200 bg-white'
                                }`}
                            >
                                <p className="text-[12px] font-bold text-gray-900">Standard System Role</p>
                                <p className="text-[11px] text-gray-500">
                                    Core operational role mapped to standard platform workflows.
                                </p>
                            </button>

                            <button
                                type="button"
                                onClick={() => setIsCustom(true)}
                                className={`text-left p-3.5 rounded-xl border cursor-pointer ${
                                    isCustom
                                        ? 'border-[#5a1c1d] bg-[#fdf8f8]'
                                        : 'border-gray-200 bg-white'
                                }`}
                            >
                                <p className="text-[12px] font-bold text-gray-900">Custom Role</p>
                                <p className="text-[11px] text-gray-500">
                                    Bespoke permission set with specialized manual permission overrides.
                                </p>
                            </button>
                        </div>
                    </div>

                    {/* 3. Permissions Assignment */}
                    <div className="bg-white rounded-2xl border border-[#ece6e2] p-6 shadow-xs">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                            <h3 className="text-sm font-bold text-gray-900">
                                {isEditMode ? '2. Permissions Assignment' : '3. Permissions Assignment'}
                            </h3>

                            <div className="flex items-center gap-4 text-[12px]">
                                <span className="text-gray-500">
                                    <strong className="text-gray-900">{selectedPermIds.length}</strong> of{' '}
                                    {allPermissions.length} selected
                                </span>
                                <button
                                    type="button"
                                    onClick={handleSelectAllFiltered}
                                    className="font-semibold text-[#5a1c1d] hover:underline cursor-pointer"
                                >
                                    Toggle All
                                </button>
                            </div>
                        </div>

                        {/* Filter Toolbar */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-gray-100">
                            <input
                                type="text"
                                placeholder="Filter by permission code or label..."
                                value={permSearch}
                                onChange={(e) => setPermSearch(e.target.value)}
                                className="px-3.5 py-1.5 text-[12px] bg-[#f8f6f5] border border-gray-200 rounded-lg focus:outline-none focus:border-[#5a1c1d] w-64"
                            />

                            <div className="flex flex-wrap items-center gap-1.5">
                                {['ALL', 'hotel', 'catalog', 'staff', 'billing'].map((mod) => (
                                    <button
                                        key={mod}
                                        type="button"
                                        onClick={() => setModuleFilter(mod)}
                                        className={`px-3 py-1 text-[11px] font-semibold rounded-full uppercase cursor-pointer ${
                                            moduleFilter === mod
                                                ? 'bg-[#5a1c1d] text-white'
                                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                    >
                                        {mod}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Module Cards Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {Object.values(groupedModules).map((group) => (
                                <div
                                    key={group.key}
                                    className="rounded-xl border border-gray-200/80 bg-[#fcfbfa] p-4"
                                >
                                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-200/60">
                                        <h4 className="text-xs font-bold text-gray-900">{group.label}</h4>
                                        <span className="text-[10px] font-semibold text-gray-400">
                                            {group.items.length} perms
                                        </span>
                                    </div>

                                    <div className="space-y-3">
                                        {group.items.map((perm) => {
                                            const checked = selectedPermIds.includes(perm.id);
                                            return (
                                                <label
                                                    key={perm.id}
                                                    className="flex items-start justify-between gap-3 p-2.5 rounded-lg bg-white border border-gray-100 hover:border-gray-200 cursor-pointer"
                                                >
                                                    <div>
                                                        <p className="text-[12px] font-semibold text-gray-900">
                                                            {perm.name}
                                                        </p>
                                                        <p className="text-[11px] text-gray-500 mt-0.5">
                                                            {perm.description}
                                                        </p>
                                                        <code className="inline-block mt-1.5 px-2 py-0.5 text-[10px] rounded bg-[#f4e6e6] text-[#5a1c1d]">
                                                            {perm.code}
                                                        </code>
                                                    </div>
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() => togglePermission(perm.id)}
                                                        className="mt-1 w-4 h-4 rounded text-[#5a1c1d] focus:ring-[#5a1c1d]"
                                                    />
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Atomic Transaction Footer Bar */}
                    <div className="bg-white rounded-2xl border border-[#ece6e2] px-6 py-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
                        <p className="text-[11px] text-gray-500">
                            Atomic Transaction: {isEditMode ? 'Updates' : 'Creates'} <strong>1</strong> role and maps{' '}
                            <strong>{selectedPermIds.length}</strong> permission{selectedPermIds.length === 1 ? '' : 's'}.
                        </p>

                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => navigate('/admin/roles')}
                                className="px-4 py-2 text-[12px] font-semibold text-gray-600 hover:text-gray-900 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="px-5 py-2.5 text-[12px] font-semibold text-white bg-[#5a1c1d] hover:bg-[#451415] disabled:opacity-60 rounded-lg transition cursor-pointer"
                            >
                                {saving
                                    ? 'Saving...'
                                    : isEditMode
                                    ? 'Save Role Changes'
                                    : 'Create Role'}
                            </button>
                        </div>
                    </div>
                </form>
            </main>
        </div>
    );
};

export default AdminRoleForm;