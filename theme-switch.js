const fs = require('fs');
const path = require('path');

const files = [
  'app/components/Simulator.tsx',
  'app/components/TelemetryPanel.tsx',
  'app/components/PhoneSimulator.tsx',
  'app/components/ThreatGauge.tsx'
];

const replacements = {
  // Backgrounds & Surfaces
  'bg-slate-900': 'bg-slate-50',
  'bg-black/40': 'bg-white/80',
  'bg-black/80': 'bg-white/90',
  'bg-black': 'bg-white',
  'bg-white/5': 'bg-slate-100',
  'bg-white/[0.02]': 'bg-slate-50',
  'bg-white/[0.03]': 'bg-slate-50',
  'bg-gradient-to-b from-[#0a0f1e] to-[#060b18]': 'bg-gradient-to-b from-slate-100 to-slate-200',
  
  // Text Colors
  'text-white': 'text-slate-900',
  'text-gray-300': 'text-slate-700',
  'text-gray-400': 'text-slate-500',
  'text-gray-500': 'text-slate-500',
  'text-gray-600': 'text-slate-400',
  
  // Borders
  'border-white/5': 'border-slate-200',
  'border-white/10': 'border-slate-200',
  'border border-white/5': 'border border-slate-200',
  
  // Cyan -> Blue for better contrast on light mode
  'text-cyan-400': 'text-blue-600',
  'text-cyan-300': 'text-blue-500',
  'bg-cyan-500/10': 'bg-blue-500/10',
  'bg-cyan-500/15': 'bg-blue-500/15',
  'bg-cyan-500/20': 'bg-blue-500/20',
  'border-cyan-500/20': 'border-blue-500/20',
  'border-cyan-500/30': 'border-blue-200',
  'border-cyan-500/40': 'border-blue-300',
  'from-cyan-500/30 to-blue-600/30': 'from-blue-100 to-indigo-100',
  'text-purple-400': 'text-purple-600',
  'border-purple-500/30': 'border-purple-300',
  'text-amber-400': 'text-amber-600',
  
  // Custom classes from CSS
  'gradient-text-cyan': 'gradient-text-light'
};

files.forEach(file => {
  const fullPath = path.join(__dirname, file);
  if (fs.existsSync(fullPath)) {
    let content = fs.readFileSync(fullPath, 'utf8');
    for (const [key, value] of Object.entries(replacements)) {
      content = content.split(key).join(value);
    }
    fs.writeFileSync(fullPath, content);
    console.log('Updated ' + file);
  }
});
