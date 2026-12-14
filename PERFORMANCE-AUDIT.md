# تقرير تدقيق وتحسين الأداء — Usta Mamnoon

التاريخ: 2026-12-15

أُنجزت تحسينات الأداء الأساسية في Usta Mamnoon. تم تحويل شاشة الرسائل إلى `FlatList` مع Pagination بحجم 20 وSkeleton، وتقليل سجل الطلبات إلى دفعات 20 مع `expo-image` و`memory-disk` cache وSkeleton. أضيفت `expo-image-manipulator@14.0.8`، ومساعد `expo-app/src/lib/optimize-image.ts`، وتم تحديث avatar إلى WebP قبل الرفع. أزيلت `SELECT *` من قوائم المناطق والفئات، وأضيفت فهارس مركبة آمنة في `drizzle/migrations/0077_performance_indexes.sql`:

```sql
CREATE INDEX IF NOT EXISTS idx_request_offers_provider_status_expiry ON public.request_offers (provider_id, status, expires_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_requests_provider_status_created ON public.service_requests (provider_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_requests_customer_status_created ON public.service_requests (customer_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_user_type_created ON public.transactions (user_id, type, created_at DESC);
```

الملفات المعدلة هي `expo-app/app/messages.tsx`, `expo-app/app/history.tsx`, `expo-app/app/profile.tsx`, `expo-app/app/admin/regions.tsx`, `expo-app/app/admin/business-categories.tsx`, `expo-app/src/components/skeleton.tsx`, `expo-app/src/lib/optimize-image.ts`, `expo-app/package.json`, `expo-app/yarn.lock`، وmigration الفهارس.

نجحت الفحوصات: `yarn tsc --noEmit`، `yarn test:parity` مع `failures: []`، `bun run typecheck`، `bun run test`، `bun run build`، ESLint، و`git diff --check`. التقييم: **8.0/10**. المتبقي هو توحيد caching عبر TanStack Query لبعض البيانات شبه الثابتة ومراجعة شاشات الإدارة الأقل استخداماً. لم تتغير إعدادات التوقيع أو JKS.
