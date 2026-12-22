import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const map = readFileSync(new URL("../src/components/mamnoon-map.tsx", import.meta.url), "utf8");
const screen = readFileSync(new URL("../app/request/[id].tsx", import.meta.url), "utf8");
const chatScreen = readFileSync(new URL("../app/request/chat/[id].tsx", import.meta.url), "utf8");
const tripChangeClient = readFileSync(new URL("../src/lib/trip-change.ts", import.meta.url), "utf8");
const finalizer = readFileSync(new URL("../../supabase/functions/auto-taxi-pricing/index.ts", import.meta.url), "utf8");
const gpsFilter = readFileSync(new URL("../src/lib/live-location-filter.ts", import.meta.url), "utf8");
const proxy = readFileSync(new URL("../../supabase/functions/maps-proxy/index.ts", import.meta.url), "utf8");

assert.match(map, /tiles\.openfreemap\.org\/styles\/liberty/, "map must use a visible road basemap");
assert.match(map, /export function Polyline/, "map renderer must expose a real geographic polyline");
assert.match(map, /LineString/, "route line must be rendered from geographic coordinates");
assert.match(screen, /function TaxiCarMarker/, "tracking screen must render a custom vehicle marker");
assert.doesNotMatch(screen, /mamnoonChatGPT\/main\/public\/vehicle-icons/, "tracking must not depend on a broken legacy vehicle image host");
assert.match(screen, /driverEtaMinutes != null/, "customer tracking must display calculated ETA when available");
assert.match(screen, /Google Routes/, "customer tracking must identify Google route traffic source");
assert.match(screen, /roadRoutePoints\.length > 1/, "route line must require actual route geometry");
assert.match(screen, /setTrackingSheetExpanded\(false\);\s*\}, \[request\?\.id\]\)/, "tracking sheet must only reset when the request changes");
assert.doesNotMatch(screen, /setTrackingSheetExpanded\(false\);\s*\}, \[request\?\.id,\s*request\?\.status\]/, "status refreshes must not collapse the tracking sheet");
assert.match(screen, /if \(active && !error && data\) setOtherProfile\(data\)/, "transient profile read failures must preserve the last known identity");
assert.match(screen, /if \(!vehicleError && vehicle\)\s*(?:\{\s*)?setVehicleDetails\(vehicle\);?\s*(?:\})?/, "vehicle details must be retained only after a successful public vehicle read");
assert.match(proxy, /TRAFFIC_AWARE_OPTIMAL/, "route proxy must request traffic-aware Google Routes");
assert.match(proxy, /TRAFFIC_ON_POLYLINE/, "route proxy must request traffic-aware route geometry");

assert.match(screen, /accessibilityLabel="الملف الشخصي"/, "live tracking must expose a profile shortcut");
assert.match(screen, /router\.push\("\/home"\)/, "home shortcut must preserve the active request");
assert.match(screen, /accessibilityLabel="خيارات أمان الرحلة"/, "live tracking must expose a safety menu");
assert.match(screen, /Share\.share\(/, "safety menu must share the current trip location");
assert.match(screen, /router\.push\("\/support"\)/, "safety menu must provide a support route");

assert.match(screen, /وقت الوصول المتوقع/, "provider tracking card must show the ETA");
assert.match(screen, /المبلغ المستحق من الزبون/, "provider tracking card must show the customer fare when available");

assert.match(screen, /account_wallet_transactions/, "provider commission must come from the authenticated provider ledger");
assert.match(screen, /commission_rate_percent/, "provider commission rate must use the server-recorded applied percentage");
assert.match(screen, /عمولة ممنون/, "provider tracking card must display the applied commission rate");

assert.match(screen, /updateGpsKalman/, "remote GPS updates must pass through the accuracy-weighted Kalman filter");
assert.match(screen, /trip_location_points/, "live tracking must consume timestamped route points with GPS accuracy");
assert.match(screen, /accuracy_m/, "Kalman measurement noise must use the reported GPS accuracy");
assert.match(screen, /snapCoordinateToRoute/, "nearby GPS fixes must be matched to the active road route");
assert.match(screen, /maxHeight: "50%"/, "tracking sheet must match the reference half-screen proportion");
assert.match(screen, /top: 210, zIndex: 30/, "recenter control must not overlap the safety button");
assert.match(screen, /gap: 56/, "home and safety buttons must use the reference vertical spacing");

assert.match(screen, /minHeight: "46%"/, "collapsed tracking sheet must occupy approximately the lower half of the reference screen");
assert.match(gpsFilter, /measurementVarianceLatitude/, "Kalman filter must weight latitude by GPS measurement accuracy");
assert.match(gpsFilter, /measurementVarianceLongitude/, "Kalman filter must weight longitude by GPS measurement accuracy");
assert.match(gpsFilter, /processNoiseMetersSquared/, "Kalman filter must account for vehicle motion between fixes");
assert.match(gpsFilter, /maximumDistanceMeters/, "road snapping must reject fixes too far from the route");

assert.match(screen, /request\.pickup_text/, "provider tracking title must use the actual pickup area");
assert.match(screen, /كيا راكب/, "large-vehicle tracking must distinguish passenger Kia category");
assert.match(screen, /كيا حمل/, "large-vehicle tracking must distinguish cargo Kia category");
assert.match(screen, /isCustomer \? otherLocation \?\? myLocation : myLocation \?\? otherLocation/, "safety sharing must use the tracked provider for customers and the provider device for providers");
assert.match(screen, /captain-car-3d\.png/, "taxi tracking must use the bundled 3D captain car");
assert.match(screen, /kia-cargo-3d\.png/, "cargo tracking must use the bundled 3D Kia cargo marker");
assert.match(screen, /kia-passenger-iraqi-3d\.png/, "passenger Kia tracking must use the bundled Iraqi 3D marker");
assert.match(screen, /usta-technician-3d\.png/, "field-service tracking must use the bundled 3D technician marker");
assert.match(screen, /vehicle_category === "large"/, "large-vehicle marker selection must use the real request category");
assert.doesNotMatch(screen, /ستوتة|stutah/i, "live tracking must not expose a stutah vehicle category");

assert.match(screen, /unreadMessageCount/, "live tracking chat action must display unread message count");
assert.match(screen, /read_at/, "tracking screen must refresh unread counts when messages are marked read");
assert.match(chatScreen, /update\(\{ read_at: readAt \}\)/, "opening the chat must mark incoming messages read under receiver RLS");
assert.match(screen, /تكسي اقتصادي/, "provider tracking must distinguish economy taxi");
assert.match(screen, /تكسي متميز/, "provider tracking must distinguish premium taxi");
assert.match(screen, /تكسي فاخر/, "provider tracking must distinguish luxury taxi");
assert.match(screen, /respondToTripChangeProposal/, "provider tracking must use the secure trip-change response RPC");
assert.match(screen, /finalizeApprovedTripChange/, "approved provider changes must use the trusted finalization Edge Function");
assert.match(screen, /tripChangePending/, "expired proposals must no longer display active approval controls");
assert.match(screen, /موافقة واعتماد/, "provider tracking must expose an approval action for customer trip changes");
assert.match(screen, /trip_change_proposals/, "provider tracking must subscribe to trip-change proposal updates");
console.log("Live tracking map regression checks passed.");

assert.equal([...screen.matchAll(/\{acceptedMapMode && isCustomer && request\.status === "accepted" && \(/g)].length, 1, "accepted-trip ETA overlay must render exactly once");
assert.match(screen, /if \(!vehicleError && vehicle\)[\s\S]{0,120}setVehicleDetails\(vehicle\)/, "vehicle details must be retained only after a successful public vehicle read");
assert.match(map, /onPress\?: \(coordinate: MamnoonCoordinate\) => void/, "map must expose geographic tap coordinates for trip changes");
assert.match(screen, /enableTreasureMagnifier=\{false\}/, "provider apps must never overlay treasure artwork on geographic tracking maps");
assert.match(screen, /submitTripChangeProposal/, "tracking UI must submit trip change proposals through the client helper");
assert.match(screen, /trip_change_proposals/, "tracking UI must subscribe to trip change proposals");
assert.match(screen, /requested_by,target_user,change_type,payload,status,response_reason,expires_at/,
assert.match(finalizer, /provider_role,type,status/, "trusted finalizer must load the provider role for service requests");
assert.match(finalizer, /request\.provider_role!==\"worker\"[\s\S]{0,160}TRIP_CHANGE_REQUIRES_USTA/,
assert.match(screen, /تغيير الوجهة/, "tracking sheet must expose destination changes");
assert.match(screen, /إضافة محطة/, "taxi and large transport tracking must expose extra stops");
assert.match(screen, /تمديد مدة العمل/, "Usta tracking must expose work duration extensions");
assert.match(screen, /extra_work_hours/, "Usta duration extension must use the backend proposal payload");
assert.match(screen, /round_trip/, "taxi trip options must support round trips");
assert.match(tripChangeClient, /respond_trip_change_proposal/, "counterparty decisions must use the guarded Supabase RPC");
assert.match(tripChangeClient, /finalizeChange/, "approved changes must be finalized through the trusted pricing Edge Function");
assert.match(tripChangeClient, /TripChangeFinalizationResult/, "trip change finalization must expose a typed result contract");
assert.doesNotMatch(tripChangeClient, /Promise<any>/, "trip change helper must not leak untyped results");
assert.match(screen, /const routeIntermediates = request\?\.type === "service" && hasServiceWorkSites/, "Usta routes must include approved work sites in order");
assert.match(screen, /tripStarted\s*\?\s*serviceStops\.map/, "taxi extra stops must be used only after the trip starts");
assert.match(screen, /serviceStops\[serviceStops\.length - 1\]/, "Usta route must target the newest approved work site");
assert.match(screen, /intermediates: routeIntermediates/, "live routes must use the role- and trip-state-specific waypoint sequence");
assert.match(proxy, /body\.intermediates/, "maps proxy must validate extra stop waypoints");
assert.match(proxy, /intermediates:intermediates\.map/, "Google Routes must receive extra stop waypoints");
assert.match(screen, /tripOptionsVisible/, "trip options must use an interactive bottom-sheet modal, not nested alerts");
assert.match(screen, /isCustomer \|\| request\.provider_id === user\?\.id/, "only the customer and assigned primary provider may submit trip changes");
assert.match(screen, /ذهاب فقط/, "trip options must allow returning to one-way travel");
assert.match(screen, /الأجرة الحالية/, "trip options must show the current agreed fare");
assert.match(screen, /الأجرة الجديدة تُحسب/, "trip options must explain when the recalculated fare becomes authoritative");
assert.match(screen, /مدة التوقف/, "trip options must expose stop duration choices");
assert.match(screen, /إضافة موقع عمل ثانٍ/, "Usta must be able to propose a second work site");
assert.match(screen, /عرض النقل المتفق عليه ثابتاً/, "large-vehicle route changes must disclose that the negotiated offer is unchanged");
assert.match(screen, /السعر المتفق عليه لا يتغير/, "Usta duration and work-site changes must disclose that the agreed price is unchanged");
assert.match(screen, /setTripOptionsVisible\(true\)/, "the trip-options action must open its interactive sheet");