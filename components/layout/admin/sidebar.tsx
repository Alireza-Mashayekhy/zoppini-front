'use client';

import {
  BarChart3,
  Book,
  Boxes,
  Briefcase,
  Eye,
  Gamepad,
  Grid2X2,
  ImageIcon,
  ListOrdered,
  MessageCircle,
  Newspaper,
  Palette,
  Percent,
  RotateCcw,
  Ruler,
  Search,
  Sparkles,
  Star,
  User,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { Separator } from '@/components/ui/separator';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';

export default function AdminSidebar({
  isAdmin,
  isSeo,
}: {
  isAdmin: boolean;
  isSeo: boolean;
}) {
  const pathname = usePathname();

  const items = [];

  if (isAdmin || isSeo) {
    items.push(
      {
        link: '/admin/categories',
        icon: Grid2X2,
        name: 'دسته‌بندی‌‌ها',
      },
      {
        link: '/admin/products',
        icon: Boxes,
        name: 'محصولات',
      },

      {
        link: '/admin/blog',
        icon: Newspaper,
        name: 'بلاگ',
      },
      {
        link: '/admin/seo',
        icon: Search,
        name: 'سئو صفحات',
      },
      {
        link: '/admin/site-images',
        icon: ImageIcon,
        name: 'تصاویر صفحه اصلی',
      },
    );
  }

  if (isAdmin) {
    items.push(
      {
        link: '/admin/rahkaran-products',
        icon: Boxes,
        name: 'محصولات راهکاران',
      },
      {
        link: '/admin/users',
        icon: User,
        name: 'کاربران',
      },
      { icon: Star, name: 'محصولات ویژه', link: '/admin/featured' },
      { icon: Star, name: 'محصولات پیشنهاد استایل', link: '/admin/style' },
      { icon: Briefcase, name: 'درخواست های سازمانی', link: '/admin/b2b' },
      { name: 'رنگ‌ها', link: '/admin/colors', icon: Palette },
      { name: 'سایزها', link: '/admin/sizes', icon: Ruler },
      {
        name: 'راهنمای محصولات',
        link: '/admin/product-guides',
        icon: Ruler,
      },
      { link: '/admin/reports', icon: BarChart3, name: 'گزارش فروش' },
      {
        link: '/admin/orders',
        icon: ListOrdered,
        name: 'سفارشات',
      },
      {
        link: '/admin/returns',
        icon: RotateCcw,
        name: 'مرجوعی‌ها',
      },
      {
        link: '/admin/contact',
        icon: MessageCircle,
        name: 'پیام های تماس با ما',
      },
      {
        link: '/admin/catalog',
        icon: Book,
        name: 'مجله دیجیتال',
      },
      {
        link: '/admin/discounts',
        icon: Percent,
        name: 'تخفیفات',
      },
      {
        link: '/admin/promotions',
        icon: Sparkles,
        name: 'پیشنهادهای ویژه',
      },
      {
        link: '/admin/gamification',
        icon: Gamepad,
        name: 'gamification',
      },
      {
        link: '/admin/analytics',
        icon: Eye,
        name: 'تحلیل رفتار کاربران',
      },
    );
  }

  return (
    <Sidebar
      collapsible="icon"
      dir="rtl"
      side="right"
      bgClassName="bg-white border-l border-sidebar-border h-[calc(100vh-52px)] mt-[52px]"
    >
      <SidebarHeader className="flex flex-row items-center">
        <SidebarTrigger />
      </SidebarHeader>

      <Separator />

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu className="gap-2">
            {items.map(item => {
              const isActive = pathname.startsWith(item.link);

              return (
                <SidebarMenuItem key={item.name}>
                  <SidebarMenuButton asChild>
                    <Link
                      href={item.link}
                      className={cn(
                        'flex items-center gap-2 border rounded-sm px-2 py-1 transition',
                        isActive
                          ? 'bg-primary/10 border-primary text-primary hover:bg-primary/10! hover:border-primary! hover:text-primary!'
                          : 'hover:bg-muted',
                      )}
                    >
                      <item.icon />
                      <span>{item.name}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter />
    </Sidebar>
  );
}
