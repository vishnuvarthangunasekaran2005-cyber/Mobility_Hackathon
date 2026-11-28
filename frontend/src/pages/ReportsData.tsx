import React, { useState, useEffect } from 'react';
import {
  FileText, Download, Upload, CheckCircle2, AlertTriangle,
  Database, RefreshCw, Table, ShieldCheck
} from 'lucide-react';
import { api } from '../services/api';

export const ReportsData: React.FC = () => {
  const [schema, setSchema] = useState<any>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    api.getDataSchema().then(setSchema).catch(console.error);
  }, []);

  const handleExportCSV = () => {
    window.open(api.exportFleetCSV(), '_blank');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    try {
      setImporting(true);
      setImportStatus(null);
      const res = await api.importTelemetryCSV(file);
      setImportStatus(res.message);
      setFile(null);
    } catch (err: any) {
      setImportStatus(`Import Error: ${err.response?.data?.detail || err.message}`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>Reports, Telemetry Import & Data Management</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-cyanPrimary/10 border border-cyanPrimary/30 text-cyanPrimary">
              OBD-II & CSV
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Export comprehensive fleet reliability intelligence reports or ingest custom vehicle telemetry.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyanPrimary text-slate-950 text-xs font-bold hover:bg-cyanHover transition-all cursor-pointer shadow-sm shadow-cyan-500/10"
        >
          <Download className="w-4 h-4" />
          <span>Export Fleet Intelligence CSV</span>
        </button>
      </div>

      {/* Main Grid: Telemetry CSV Ingest + Reports Center */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CSV Telemetry Import */}
        <div className="bg-surface border border-borderMuted rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyanPrimary/10 text-cyanPrimary border border-cyanPrimary/20">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Import Telemetry Stream (CSV / OBD-II)</h3>
              <p className="text-xs text-slate-400">Upload recorded vehicle sensor logs to update real health baselines</p>
            </div>
          </div>

          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div className="border-2 border-dashed border-borderMuted rounded-xl p-6 text-center hover:border-cyanPrimary/40 transition-colors bg-background/50">
              <input
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
                id="telemetry-file-upload"
              />
              <label
                htmlFor="telemetry-file-upload"
                className="cursor-pointer flex flex-col items-center justify-center gap-2"
              >
                <Database className="w-8 h-8 text-cyanPrimary" />
                <span className="text-xs font-semibold text-slate-200">
                  {file ? file.name : 'Click to select CSV file from computer'}
                </span>
                <span className="text-[11px] text-slate-400">
                  Supports vehicle_code, engine_temp, vibration, battery_voltage, etc.
                </span>
              </label>
            </div>

            {importStatus && (
              <div className="p-3 bg-cyanPrimary/10 border border-cyanPrimary/30 rounded-lg text-xs text-cyanPrimary">
                {importStatus}
              </div>
            )}

            <button
              type="submit"
              disabled={!file || importing}
              className="w-full py-2.5 rounded-lg bg-cyanPrimary text-slate-950 font-bold text-xs hover:bg-cyanHover disabled:opacity-40 transition-all cursor-pointer"
            >
              {importing ? 'Validating & Processing Records...' : 'Upload & Process Telemetry'}
            </button>
          </form>
        </div>

        {/* Expected CSV Schema Documentation */}
        <div className="bg-surface border border-borderMuted rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Table className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Documented OBD-II Ingestion Schema</h3>
              <p className="text-xs text-slate-400">Supported columns for physical sensor streams</p>
            </div>
          </div>

          {schema ? (
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Required Columns:</span>
                <div className="flex flex-wrap gap-1.5">
                  {schema.required_columns.map((c: string) => (
                    <span key={c} className="px-2 py-0.5 rounded bg-surfaceLight border border-borderMuted font-mono text-slate-300">
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Optional Columns:</span>
                <div className="flex flex-wrap gap-1.5">
                  {schema.optional_columns.map((c: string) => (
                    <span key={c} className="px-2 py-0.5 rounded bg-surfaceLight border border-borderMuted font-mono text-slate-400">
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Sample Row Record:</span>
                <pre className="bg-background/80 p-3 rounded-lg border border-borderMuted font-mono text-[11px] text-cyanPrimary overflow-x-auto">
                  {JSON.stringify(schema.sample_row, null, 2)}
                </pre>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400">Loading schema specs...</p>
          )}
        </div>
      </div>
    </div>
  );
};
