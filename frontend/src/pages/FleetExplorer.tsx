import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Truck, Search, Filter, ArrowUpDown, ChevronRight,
  ShieldCheck, AlertTriangle, TrendingDown, RefreshCw, LayoutGrid, List
} from 'lucide-react';
import { api } from '../services/api';
import { Vehicle } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';

export const FleetExplorer: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Filters
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedRisk, setSelectedRisk] = useState(searchParams.get('risk') || 'all');
  const [selectedStatus, setSelectedStatus] = useState(searchParams.get('status') || 'all');
  const [sortBy, setSortBy] = useState('current_health');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      const data = await api.getVehicles({
        type: selectedType,
        risk: selectedRisk,
        status: selectedStatus,
        search: searchTerm,
        sort_by: sortBy,
        sort_order: sortOrder
      });
      setVehicles(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, [selectedType, selectedRisk, selectedStatus, sortBy, sortOrder]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchVehicles();
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>Fleet Explorer</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-cyanPrimary/10 border border-cyanPrimary/30 text-cyanPrimary">
              {vehicles.length} Units Connected
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Search, filter, and inspect individual vehicle degradation baselines and health indices.
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-2">
          <div className="bg-surface border border-borderMuted rounded-lg p-1 flex items-center">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded text-xs transition-all cursor-pointer ${viewMode === 'grid' ? 'bg-cyanPrimary/20 text-cyanPrimary' : 'text-slate-400 hover:text-white'}`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded text-xs transition-all cursor-pointer ${viewMode === 'table' ? 'bg-cyanPrimary/20 text-cyanPrimary' : 'text-slate-400 hover:text-white'}`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={fetchVehicles}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-borderMuted text-xs text-slate-300 hover:text-white hover:border-slate-600 transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-surface border border-borderMuted rounded-xl p-4 space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by code (e.g. V-014), model (e.g. Sprinter), registration..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-background border border-borderMuted text-xs rounded-lg pl-9 pr-4 py-2.5 text-slate-200 placeholder-slate-400 focus:outline-none focus:border-cyanPrimary focus:ring-1 focus:ring-cyanPrimary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Category Filter */}
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="bg-background border border-borderMuted text-xs rounded-lg px-3 py-2 text-slate-300 focus:outline-none focus:border-cyanPrimary cursor-pointer"
            >
              <option value="all">All Categories</option>
              <option value="Delivery Van">Delivery Van</option>
              <option value="Heavy Truck">Heavy Truck</option>
              <option value="Transit Bus">Transit Bus</option>
              <option value="Passenger Car">Passenger Car</option>
            </select>

            {/* Risk Filter */}
            <select
              value={selectedRisk}
              onChange={(e) => setSelectedRisk(e.target.value)}
              className="bg-background border border-borderMuted text-xs rounded-lg px-3 py-2 text-slate-300 focus:outline-none focus:border-cyanPrimary cursor-pointer"
            >
              <option value="all">All Risk Tiers</option>
              <option value="Healthy">Healthy</option>
              <option value="Moderate">Moderate</option>
              <option value="Critical">Critical</option>
            </select>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-background border border-borderMuted text-xs rounded-lg px-3 py-2 text-slate-300 focus:outline-none focus:border-cyanPrimary cursor-pointer"
            >
              <option value="current_health">Sort: Health Score</option>
              <option value="maintenance_debt">Sort: Maintenance Debt</option>
              <option value="mileage">Sort: Mileage</option>
              <option value="year">Sort: Model Year</option>
            </select>

            {/* Sort Order Button */}
            <button
              type="button"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="px-3 py-2 rounded-lg bg-surfaceLight border border-borderMuted text-xs text-slate-300 hover:text-white cursor-pointer flex items-center gap-1"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>{sortOrder === 'asc' ? 'Asc' : 'Desc'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Content Rendering */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <RefreshCw className="w-7 h-7 text-cyanPrimary animate-spin" />
          <p className="text-xs text-slate-400">Loading vehicles...</p>
        </div>
      ) : vehicles.length === 0 ? (
        <div className="text-center py-16 bg-surface border border-borderMuted rounded-xl">
          <Truck className="w-10 h-10 text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-300">No vehicles match current filters</p>
          <p className="text-xs text-slate-400 mt-1">Try resetting the search terms or filters above.</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {vehicles.map((v) => (
            <div
              key={v.id}
              onClick={() => navigate(`/fleet/${v.id}`)}
              className="bg-surface border border-borderMuted rounded-xl p-5 hover:border-cyanPrimary/50 transition-all cursor-pointer group shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-extrabold text-white group-hover:text-cyanPrimary transition-colors">
                    {v.vehicle_code}
                  </span>
                  <StatusBadge status={v.risk_status} />
                </div>
                <p className="text-xs font-semibold text-slate-300">{v.model}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{v.type} • {v.year} • {v.registration}</p>

                {/* Score Meters */}
                <div className="mt-4 space-y-2 border-t border-borderMuted pt-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Health Index</span>
                      <span className={`font-mono font-bold ${v.current_health >= 85 ? 'text-emerald-400' : v.current_health >= 65 ? 'text-amber-400' : 'text-rose-400'}`}>
                        {v.current_health}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${v.current_health >= 85 ? 'bg-emerald-500' : v.current_health >= 65 ? 'bg-amber-500' : 'bg-rose-500'}`}
                        style={{ width: `${v.current_health}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Maintenance Debt</span>
                      <span className="font-mono font-bold text-slate-300">
                        {v.maintenance_debt} / 100
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${v.maintenance_debt >= 70 ? 'bg-rose-500' : v.maintenance_debt >= 40 ? 'bg-amber-500' : 'bg-cyanPrimary'}`}
                        style={{ width: `${v.maintenance_debt}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-borderMuted flex items-center justify-between text-[11px] text-slate-400">
                <span>{v.mileage.toLocaleString()} km</span>
                <span className="text-cyanPrimary font-semibold flex items-center group-hover:translate-x-1 transition-transform">
                  View Intelligence <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Table View */
        <div className="bg-surface border border-borderMuted rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surfaceLight/60 text-slate-400 uppercase text-[10px] tracking-wider border-b border-borderMuted">
                <tr>
                  <th className="py-3 px-4">Vehicle Code</th>
                  <th className="py-3 px-4">Model & Type</th>
                  <th className="py-3 px-4">Year</th>
                  <th className="py-3 px-4">Mileage</th>
                  <th className="py-3 px-4">Health Index</th>
                  <th className="py-3 px-4">Maintenance Debt</th>
                  <th className="py-3 px-4">Risk Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderMuted text-slate-300">
                {vehicles.map((v) => (
                  <tr
                    key={v.id}
                    onClick={() => navigate(`/fleet/${v.id}`)}
                    className="hover:bg-surfaceLight/50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-bold text-white font-mono">{v.vehicle_code}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-200">{v.model}</div>
                      <div className="text-[10px] text-slate-400">{v.type}</div>
                    </td>
                    <td className="py-3 px-4">{v.year}</td>
                    <td className="py-3 px-4 font-mono">{v.mileage.toLocaleString()} km</td>
                    <td className="py-3 px-4">
                      <span className={`font-mono font-bold ${v.current_health >= 85 ? 'text-emerald-400' : v.current_health >= 65 ? 'text-amber-400' : 'text-rose-400'}`}>
                        {v.current_health}%
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-200">{v.maintenance_debt}</td>
                    <td className="py-3 px-4"><StatusBadge status={v.risk_status} /></td>
                    <td className="py-3 px-4 text-right">
                      <span className="text-cyanPrimary hover:underline font-semibold flex items-center justify-end">
                        Detail <ChevronRight className="w-3.5 h-3.5 ml-1" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
