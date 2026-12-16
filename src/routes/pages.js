import { Router } from 'express';
import { renderPage } from '../services/template.js';

const PAGE_TITLE = 'ApnaDoc - Your Health, Our Priority';

const PAGES = [
  {
    path: '/',
    view: 'home',
    styles: ['/css/pages/home.css'],
  },
  {
    path: '/auth',
    view: 'auth',
    styles: ['/css/pages/auth.css'],
    scripts: ['/js/pages/auth.js'],
  },
  {
    path: '/auth/register',
    view: 'auth-register',
    styles: ['/css/pages/auth.css'],
    scripts: ['/js/pages/auth-register.js'],
  },
  {
    path: '/dashboard',
    view: 'dashboard',
    access: 'user',
    styles: ['/css/pages/dashboard.css'],
  },
  {
    path: '/appointments',
    view: 'appointments',
    access: 'user',
    styles: ['/css/pages/appointments.css'],
    scripts: ['/js/pages/appointments.js'],
  },
  {
    path: '/appointments/book',
    view: 'appointments/book',
    access: 'user',
    styles: ['/css/pages/book.css'],
    scripts: ['/js/pages/book-appointment.js'],
  },
  {
    path: '/beds/book',
    view: 'beds/book',
    access: 'user',
    styles: ['/css/pages/book.css'],
    scripts: ['/js/pages/book-bed.js'],
  },
  {
    path: '/ai-assistant',
    view: 'ai-assistant',
    access: 'user',
    styles: ['/css/pages/ai-assistant.css'],
    scripts: ['/js/pages/ai-assistant.js'],
  },
  {
    path: '/emergency',
    view: 'emergency',
    styles: ['/css/pages/emergency.css'],
    scripts: ['/js/pages/emergency.js'],
  },
  {
    path: '/contact',
    view: 'contact',
    styles: ['/css/pages/contact.css'],
    scripts: ['/js/pages/contact.js'],
  },
  {
    path: '/admin/appointments',
    view: 'admin/appointments',
    access: 'admin',
    styles: ['/css/pages/admin.css'],
    scripts: ['/js/pages/admin-appointments.js'],
  },
  {
    path: '/admin/beds',
    view: 'admin/beds',
    access: 'admin',
    styles: ['/css/pages/admin.css'],
    scripts: ['/js/pages/admin-beds.js'],
  },
  {
    path: '/admin/patients',
    view: 'admin/patients',
    access: 'admin',
    styles: ['/css/pages/admin.css'],
    scripts: ['/js/pages/admin-patients.js'],
  },
];

export function createPageRouter() {
  const router = Router();

  for (const page of PAGES) {
    router.get(page.path, (request, response) => {
      const user = request.session?.user || null;

      if (page.access === 'user' && !user) {
        return response.redirect('/auth');
      }
      if (page.access === 'admin' && (!user || user.role !== 'admin')) {
        return response.redirect('/auth');
      }

      return response.type('html').send(
        renderPage({
          view: page.view,
          user,
          title: PAGE_TITLE,
          styles: page.styles || [],
          scripts: page.scripts || [],
        })
      );
    });
  }

  return router;
}
