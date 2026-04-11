import { Outlet } from 'react-router-dom';
import BottomNav from './BottomNav';

const MobileAppLayout = () => {
  return (
    <div className="flex flex-col h-screen-safe w-full bg-slate-100 items-center overflow-hidden">
      <div className="flex flex-col w-full max-w-md h-full bg-white relative shadow-2xl overflow-hidden">
        
        <main className="flex-1 overflow-y-auto w-full pb-28 scroll-smooth">
          <Outlet />
        </main>

        <BottomNav />

      </div>
    </div>
  );
};

export default MobileAppLayout;