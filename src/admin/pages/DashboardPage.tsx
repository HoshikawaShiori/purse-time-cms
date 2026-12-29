import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  FileText,
  Globe,
  LayoutTemplate,
  Mail,
  PanelRight,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import type { AnalyticsOverview, InquiryRecord } from '../../types/admin';
import { adminApiProvider } from '../providers/adminApiProvider';

interface DashboardPageProps {
  basePath: string;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ basePath }) => {
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [recentInquiries, setRecentInquiries] = useState<InquiryRecord[]>([]);
  const [newCount, setNewCount] = useState(0);
  const prefix = basePath.replace(/\/+$/, '');

  useEffect(() => {
    void Promise.all([
      adminApiProvider.getAnalyticsOverview(),
      adminApiProvider.listInquiries(),
    ]).then(([ov, inqs]) => {
      setAnalytics(ov);
      setRecentInquiries(inqs.slice(0, 4));
      setNewCount(inqs.filter((i) => i.status === 'new').length);
    });
  }, []);

  if (!analytics) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-8 md:px-8" aria-busy="true">
        <div className="h-8 w-56 animate-pulse bg-raised" />
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((n) => (
            <div key={n} className="h-28 animate-pulse border border-hairline bg-surface" />
          ))}
        </div>
      </div>
    );
  }

  const maxWeek = Math.max(...analytics.inquiriesByWeek.map((w) => w.count), 1);
  const maxMaison = Math.max(...analytics.demandByMaison.map((m) => m.inquiries), 1);

  const quickTasks = [
    {
      title: 'Edit Homepage',
      hint: 'Update main banner, text, and featured bags',
      to: `${prefix}/pages/page-home/editor`,
      icon: FileText,
    },
    {
      title: 'Add a Handbag',
      hint: 'Create a new bag listing with photos and details',
      to: `${prefix}/products/new`,
      icon: Plus,
    },
    {
      title: 'Edit Side Menu',
      hint: 'Update menu links, drawer style, and colors',
      to: `${prefix}/elements?tab=menu`,
      icon: PanelRight,
    },
    {
      title: 'Header & Logo',
      hint: 'Change top navigation links and brand logos',
      to: `${prefix}/elements?tab=header`,
      icon: LayoutTemplate,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-6">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-heading">
            Overview
          </h1>
          <p className="mt-1 font-sans text-sm text-ink-2">
            {analytics.rangeLabel} · Manage handbags, customer inquiries, and live website pages.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`${prefix}/products/new`}
            className="inline-flex h-9 items-center gap-1.5 border border-control bg-surface px-3.5 text-xs font-medium text-heading transition-colors hover:border-rose"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Handbag
          </Link>
          <Link
            to={`${prefix}/pages/page-home/editor`}
            className="inline-flex h-9 items-center gap-1.5 bg-[#122A55] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#B53555]"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Homepage
          </Link>
        </div>
      </div>

      {/* Common Showroom Tasks Strip — 1-click entry for non-technical staff */}
      <div className="mt-6">
        <h2 className="text-xs font-semibold text-ink-3">Quick Tasks</h2>
        <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickTasks.map((task) => {
            const Icon = task.icon;
            return (
              <Link
                key={task.title}
                to={task.to}
                className="group flex items-start justify-between gap-3 border border-hairline bg-surface p-4 transition-colors hover:border-gold"
              >
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-2 text-sm font-medium text-heading group-hover:text-accent-ink">
                    <Icon className="h-4 w-4 shrink-0 text-gold-ink" aria-hidden="true" />
                    <span>{task.title}</span>
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-3">{task.hint}</p>
                </div>
                <ArrowRight
                  aria-hidden="true"
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:text-accent-ink"
                />
              </Link>
            );
          })}
        </div>
      </div>

      {/* 4 Interactive KPI Stat Cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Link
          to={`${prefix}/products`}
          className="group border border-hairline bg-surface p-5 transition-colors hover:border-gold"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-3">Total Handbags</p>
            <ArrowRight
              aria-hidden="true"
              className="h-3.5 w-3.5 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100"
            />
          </div>
          <p className="mt-2 font-sans text-3xl font-semibold tabular-nums text-heading">
            {analytics.kpis.totalProducts}
          </p>
          <p className="mt-1 text-xs text-ink-2">
            {analytics.kpis.featuredProducts} featured first
          </p>
        </Link>

        <Link
          to={`${prefix}/inquiries`}
          className="group border border-hairline bg-surface p-5 transition-colors hover:border-gold"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-3">Inquiries (30 days)</p>
            {newCount > 0 && (
              <span className="bg-[#B53555]/15 px-1.5 py-0.5 text-[10px] font-semibold text-accent-ink">
                {newCount} new
              </span>
            )}
          </div>
          <p className="mt-2 font-sans text-3xl font-semibold tabular-nums text-heading">
            {analytics.kpis.inquiries30d}
          </p>
          <p className="mt-1 text-xs text-[#15803D] dark:text-[#4ADE80]">
            +{analytics.kpis.inquiriesDeltaPct}% vs previous 30 days
          </p>
        </Link>

        <div className="border border-hairline bg-surface p-5">
          <p className="text-xs font-medium text-ink-3">Product Page Views (30 days)</p>
          <p className="mt-2 font-sans text-3xl font-semibold tabular-nums text-heading">
            {analytics.kpis.dossierViews30d.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#15803D] dark:text-[#4ADE80]">
            +{analytics.kpis.viewsDeltaPct}% vs previous 30 days
          </p>
        </div>

        <Link
          to={`${prefix}/pages`}
          className="group border border-hairline bg-surface p-5 transition-colors hover:border-gold"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-3">Live Pages</p>
            <ArrowRight
              aria-hidden="true"
              className="h-3.5 w-3.5 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100"
            />
          </div>
          <p className="mt-2 font-sans text-3xl font-semibold tabular-nums text-heading">
            {analytics.kpis.publishedPages}
          </p>
          <p className="mt-1 text-xs text-ink-2">Editable in Page Builder</p>
        </Link>
      </div>

      {/* Live Website Pixel & Event Telemetry Strip (GA4 + First-Party Pixel) */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-3">
              <Activity className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
              Website Page Views (30 days)
            </p>
            <Link
              to={`${prefix}/settings`}
              className="text-[11px] font-medium text-accent-ink hover:underline"
            >
              GA4 / CRM
            </Link>
          </div>
          <p className="mt-2 font-sans text-2xl font-semibold tabular-nums text-heading">
            {(analytics.kpis.pageViews30d ?? 0).toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-ink-2">
            {(analytics.kpis.uniqueSessions30d ?? 0).toLocaleString()} sessions ·{' '}
            {analytics.kpis.inquiryOpens30d ?? 0} inquiry opens ·{' '}
            {analytics.kpis.conversionRatePct ?? 0}% conv.
          </p>
        </div>

        <div className="border border-hairline bg-surface p-5">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-3">
            <FileText className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
            Top Visited Pages
          </p>
          {analytics.topPages && analytics.topPages.length > 0 ? (
            <ul className="mt-2.5 grid gap-1.5 text-xs" role="list">
              {analytics.topPages.slice(0, 3).map((pg) => (
                <li key={pg.path} className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-heading">{pg.path}</span>
                  <span className="shrink-0 font-mono text-ink-2">{pg.views}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-xs text-ink-3">
              Live page_view events appear here as visitors browse the storefront.
            </p>
          )}
        </div>

        <div className="border border-hairline bg-surface p-5">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-3">
            <Globe className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
            Traffic Sources &amp; UTM
          </p>
          {analytics.topSources && analytics.topSources.length > 0 ? (
            <ul className="mt-2.5 grid gap-1.5 text-xs" role="list">
              {analytics.topSources.slice(0, 3).map((src) => (
                <li key={src.source} className="flex items-center justify-between gap-2">
                  <span className="truncate text-heading">{src.source}</span>
                  <span className="shrink-0 font-mono text-ink-2">{src.visits}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-xs text-ink-3">
              Tracks direct visits, referrers, and UTM campaign tags automatically.
            </p>
          )}
        </div>
      </div>

      {/* Main Analytics Row: Asymmetric 2/3 + 1/3 */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="border border-hairline bg-surface p-6">
          <h2 className="text-sm font-semibold text-heading">Weekly Inquiries</h2>
          <p className="mt-0.5 text-xs text-ink-3">Email inquiries received over the last 4 weeks</p>
          <div className="mt-6 grid h-48 grid-cols-4 items-end gap-6 border-b border-hairline pb-3">
            {analytics.inquiriesByWeek.map((wk, idx) => {
              const pct = Math.round((wk.count / maxWeek) * 100);
              const isLatest = idx === analytics.inquiriesByWeek.length - 1;
              return (
                <div key={wk.label} className="flex h-full flex-col items-center justify-end gap-2">
                  <span className="font-mono text-xs font-medium text-heading">{wk.count}</span>
                  <div
                    className={`w-full max-w-16 transition-all ${
                      isLatest ? 'bg-[#B53555]' : 'bg-[#122A55]/75 dark:bg-[#DFB572]/65'
                    }`}
                    style={{ height: `${Math.max(12, pct)}%` }}
                  />
                  <span className="font-mono text-[11px] text-ink-3">{wk.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="border border-hairline bg-surface p-6">
          <h2 className="text-sm font-semibold text-heading">Interest by Brand</h2>
          <p className="mt-0.5 text-xs text-ink-3">Inquiries and page views by brand</p>
          <ul className="mt-5 grid gap-4" role="list">
            {analytics.demandByMaison.map((m) => (
              <li key={m.key}>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-medium text-heading">{m.maison}</span>
                  <span className="font-mono text-ink-2">
                    {m.inquiries} inq · {m.views} views
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full bg-raised">
                  <div
                    className="h-full bg-[#B47C2E]"
                    style={{ width: `${Math.round((m.inquiries / maxMaison) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Bottom Tables: Top Pieces + Recent Inquiries */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="border border-hairline bg-surface p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-heading">
              <ShoppingBag className="h-4 w-4 text-gold-ink" aria-hidden="true" />
              Most Viewed Handbags
            </h2>
            <Link
              to={`${prefix}/products`}
              className="inline-flex items-center gap-1 text-xs font-medium text-accent-ink hover:underline"
            >
              Manage all <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
          <ul className="divide-y divide-hairline" role="list">
            {analytics.topProducts.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <Link
                    to={`${prefix}/products/${p.id}`}
                    className="font-medium text-heading hover:text-accent-ink"
                  >
                    {p.fullName}
                  </Link>
                  <p className="text-xs text-ink-3">{p.maison}</p>
                </div>
                <div className="text-right font-mono text-xs text-ink-2">
                  <p>{p.views} views</p>
                  <p className="text-gold-ink">{p.inquiries} inquiries</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="border border-hairline bg-surface p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-heading">
              <Mail className="h-4 w-4 text-gold-ink" aria-hidden="true" />
              Recent Inquiries
            </h2>
            <Link
              to={`${prefix}/inquiries`}
              className="inline-flex items-center gap-1 text-xs font-medium text-accent-ink hover:underline"
            >
              Open inbox <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
          <ul className="divide-y divide-hairline" role="list">
            {recentInquiries.map((inq) => (
              <li key={inq.id} className="py-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={`${prefix}/inquiries`}
                    className="font-medium text-heading hover:text-accent-ink"
                  >
                    {inq.name}
                  </Link>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-medium capitalize ${
                      inq.status === 'new'
                        ? 'bg-[#B53555]/15 text-accent-ink'
                        : inq.status === 'replied'
                          ? 'bg-[#16A34A]/15 text-[#15803D] dark:text-[#4ADE80]'
                          : 'bg-raised text-ink-3'
                    }`}
                  >
                    {inq.status}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-ink-2">
                  {inq.pieceName ?? 'General inquiry'} · {inq.email}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
