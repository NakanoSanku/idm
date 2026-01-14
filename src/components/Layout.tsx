import Sidebar from './Sidebar';
import Header from './Header';
import DownloadList from './DownloadList';

interface LayoutProps {
  onAddDownload: () => void;
  onSettings: () => void;
}

function AmbientBackground() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none">
      {/* Base radial gradient from top */}
      <div 
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse 80% 50% at 50% -20%, rgba(0, 212, 255, 0.15), transparent)'
        }}
      />
      
      {/* Primary blob - top center, accent cyan */}
      <div 
        className="absolute top-[-200px] left-1/2 -translate-x-1/2 w-[900px] h-[1400px] rounded-full animate-float-blob"
        style={{
          background: 'radial-gradient(ellipse at center, var(--accent-cyan) 0%, transparent 70%)',
          opacity: 0.25,
          filter: 'blur(150px)'
        }}
      />
      
      {/* Secondary blob - left side, purple/pink */}
      <div 
        className="absolute top-[20%] left-[-100px] w-[600px] h-[800px] rounded-full animate-float-blob-reverse"
        style={{
          background: 'radial-gradient(ellipse at center, var(--accent-magenta) 0%, transparent 70%)',
          opacity: 0.15,
          filter: 'blur(120px)'
        }}
      />
      
      {/* Tertiary blob - right side, indigo/blue */}
      <div 
        className="absolute top-[40%] right-[-50px] w-[500px] h-[700px] rounded-full animate-float-blob-slow"
        style={{
          background: 'radial-gradient(ellipse at center, #6366f1 0%, transparent 70%)',
          opacity: 0.12,
          filter: 'blur(100px)'
        }}
      />
      
      {/* Noise texture overlay */}
      <div 
        className="absolute inset-0"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          opacity: 0.03
        }}
      />
      
      {/* Optional grid overlay */}
      <div 
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
                           linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: '64px 64px'
        }}
      />
    </div>
  );
}

export default function Layout({ onAddDownload, onSettings }: LayoutProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-bg-primary">
      <AmbientBackground />
      <div className="relative z-10 flex h-screen">
        <Sidebar />
        <div className="flex flex-1 flex-col overflow-hidden">
          <Header onAddTask={onAddDownload} onSettings={onSettings} />
          <main className="flex-1 overflow-auto p-6">
            <DownloadList onAddDownload={onAddDownload} />
          </main>
        </div>
      </div>
    </div>
  );
}
