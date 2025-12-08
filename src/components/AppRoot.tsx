import { Outlet } from "react-router-dom";
import { MainLayout } from '@/components/layout/MainLayout';
import { Toaster } from '@/components/ui/sonner';
export default function AppRoot() {
  return (
    <MainLayout>
      <Outlet />
      <Toaster richColors closeButton />
    </MainLayout>
  );
}