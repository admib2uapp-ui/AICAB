import React, { useState } from 'react';
import { CabinetrySpecs } from '../types';
import { generateCabinetModel, generateProjectPDF, calculateNestingLayout } from '../services/manufacturingService';

interface SpecsViewProps {
  specs: CabinetrySpecs;
}

const SpecsView: React.FC<SpecsViewProps> = ({ specs }) => {
  const [view, setView] = useState<'schedule' | 'nesting'>('schedule');

  if (!specs) return null;

  const handleDownloadPDF = () => {
    const doc = generateProjectPDF(specs);
    doc.save(`${specs.project_meta.client_name.replace(/\s+/g, '_')}_Production_Report.pdf`);
  };

  const handleDownloadDXF = (cabId: string, width: number, height: number, depth: number) => {
    const model = generateCabinetModel(width, height, depth);
    const blob = new Blob([model.dxf], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cabId}_SIDE_PANEL.dxf`;
    a.click();
  };

  // Nesting Calculation
  const sheets = calculateNestingLayout(specs);

  return (
    <div className="h-full overflow-y-auto bg-slate-900 flex flex-col">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-700 bg-slate-850 flex justify-between items-center sticky top-0 z-10">
        <div className="flex gap-2">
            <button 
                onClick={() => setView('schedule')}
                className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${view === 'schedule' ? 'bg-brand-blue text-white' : 'text-slate-400 hover:text-white'}`}
            >
                Cabinet Schedule
            </button>
            <button 
                onClick={() => setView('nesting')}
                className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${view === 'nesting' ? 'bg-brand-blue text-white' : 'text-slate-400 hover:text-white'}`}
            >
                Sheet Optimization
            </button>
        </div>
        <div className="flex gap-2">
            <button 
                onClick={handleDownloadPDF}
                className="px-4 py-2 bg-slate-100 hover:bg-white text-slate-900 text-sm font-bold rounded-md transition-colors flex items-center gap-2"
            >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                PDF Report
            </button>
            <button 
                onClick={() => {
                    const blob = new Blob([JSON.stringify(specs, null, 2)], {type: 'application/json'});
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'cabinet_specs.json';
                    a.click();
                }}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-sm font-medium rounded-md text-slate-300 transition-colors"
            >
                JSON
            </button>
        </div>
      </div>

      <div className="p-4 md:p-8 max-w-5xl mx-auto w-full">
        {view === 'schedule' ? (
             <div className="space-y-6">
             {/* Header */}
             <div className="pb-4">
               <h2 className="text-2xl font-bold text-white">Project Specification</h2>
               <p className="text-brand-blue font-mono text-sm mt-1">
                 {specs.project_meta.client_name} | Scale: {specs.project_meta.scaling_method}
               </p>
             </div>
     
             {/* Alerts */}
             {specs.alerts && specs.alerts.length > 0 && (
               <div className="bg-brand-orange/10 border border-brand-orange/30 p-4 rounded-md">
                 <h3 className="text-brand-orange font-bold text-sm uppercase mb-2">Engineering Alerts</h3>
                 <ul className="list-disc list-inside text-slate-300 text-sm">
                   {specs.alerts.map((alert, idx) => <li key={idx}>{alert}</li>)}
                 </ul>
               </div>
             )}
     
             {/* Cabinet List */}
             <div className="space-y-4">
               <h3 className="text-lg font-semibold text-white">Cabinet Schedule</h3>
               {specs.cabinets.map((cab) => (
                 <div key={cab.id} className="bg-slate-800 rounded-lg p-4 border border-slate-700 hover:border-slate-500 transition-colors">
                   <div className="flex justify-between items-center mb-4">
                     <div className="flex items-center gap-3">
                       <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-mono font-bold">
                         {cab.id.split('_')[1] || '01'}
                       </div>
                       <div>
                         <h4 className="font-bold text-white">{cab.name}</h4>
                         <p className="text-xs text-slate-400 font-mono">{cab.type.toUpperCase()}</p>
                       </div>
                     </div>
                     <div className="text-right">
                        <div className="font-mono text-sm text-brand-blue">
                            {cab.dimensions.width}W x {cab.dimensions.height}H x {cab.dimensions.depth}D
                        </div>
                        <button 
                            onClick={() => handleDownloadDXF(cab.id, cab.dimensions.width, cab.dimensions.height, cab.dimensions.depth)}
                            className="text-xs text-slate-500 hover:text-brand-orange mt-1 underline"
                        >
                            Download DXF (CNC)
                        </button>
                     </div>
                   </div>
     
                   {/* Cut List */}
                   <div className="bg-slate-900/50 rounded p-3 text-xs font-mono space-y-1">
                     <div className="grid grid-cols-12 text-slate-500 border-b border-slate-700 pb-1 mb-1">
                       <span className="col-span-6">PART</span>
                       <span className="col-span-4">DIMS (mm)</span>
                       <span className="col-span-2">MAT</span>
                     </div>
                     {cab.components.map((part, i) => (
                       <div key={i} className="grid grid-cols-12 text-slate-300">
                         <span className="col-span-6 truncate">{part.part_name}</span>
                         <span className="col-span-4">{part.dimensions.l} x {part.dimensions.w}</span>
                         <span className="col-span-2 text-right">{part.thickness}mm</span>
                       </div>
                     ))}
                   </div>
                 </div>
               ))}
             </div>
     
             {/* BOM */}
             <div className="bg-slate-800 rounded-lg p-6 border-t-4 border-brand-blue mt-8">
                 <h3 className="text-lg font-bold text-white mb-4">Bill of Materials Estimate</h3>
                 <div className="grid grid-cols-2 gap-4">
                     <div className="bg-slate-900 p-4 rounded text-center">
                         <div className="text-3xl font-bold text-white">{specs.bill_of_materials_summary.total_sheets_18mm}</div>
                         <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">Sheets (18mm)</div>
                     </div>
                     <div className="bg-slate-900 p-4 rounded text-center">
                         <div className="text-3xl font-bold text-white">${specs.bill_of_materials_summary.hardware_cost_estimate}</div>
                         <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">Est. Hardware Cost</div>
                     </div>
                 </div>
             </div>
           </div>
        ) : (
            // NESTING VIEW
            <div className="space-y-6">
                <div className="pb-4">
                    <h2 className="text-2xl font-bold text-white">Optimization Preview</h2>
                    <p className="text-slate-400 text-sm">Visual estimation of part fitting on 2400x1200mm sheets.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {sheets.map((sheet: any) => (
                        <div key={sheet.id} className="bg-slate-800 p-4 rounded-lg border border-slate-700">
                            <div className="flex justify-between mb-2">
                                <span className="font-bold text-white">Sheet #{sheet.id}</span>
                                <span className="text-xs text-slate-400">18mm Melamine</span>
                            </div>
                            {/* Sheet Visualization */}
                            <div className="bg-slate-700 w-full aspect-[2/1] relative overflow-hidden border border-slate-600">
                                {/* Simple visualization of parts packed randomly for effect */}
                                {sheet.parts.map((part: any, i: number) => {
                                    // Hacky visual distribution for demo purposes
                                    const wPerc = (part.dimensions.l / 2400) * 100;
                                    const hPerc = (part.dimensions.w / 1200) * 100;
                                    return (
                                        <div 
                                            key={i}
                                            className="absolute bg-brand-orange/20 border border-brand-orange/50 hover:bg-brand-orange/40 transition-colors"
                                            style={{
                                                width: `${wPerc}%`,
                                                height: `${hPerc}%`,
                                                left: `${(i * 10) % 80}%`, // Fake packing visual
                                                top: `${Math.floor(i / 8) * 20}%`
                                            }}
                                            title={`${part.part_name}: ${part.dimensions.l}x${part.dimensions.w}`}
                                        ></div>
                                    )
                                })}
                            </div>
                            <div className="mt-2 text-right text-xs text-slate-500">
                                Used Area: {Math.round((sheet.usedArea / (2400*1200)) * 100)}%
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default SpecsView;
