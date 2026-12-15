import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Minus, RotateCcw, Scale, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../contexts/AppContext.tsx';
import { pickLocalized } from '../../i18n/translations.ts';
import type { AmenityDTO, RoomTypeDTO } from '../../types/hotel.ts';
import { FacilityIcon, SafeImage } from '../shared/FacilityIcon.tsx';
import {
  Button,
  Dropdown,
  Modal,
  SegmentedTabs,
  SurfaceCard,
} from '../ui/index.ts';

type RoomFilter = 'all' | 'single' | 'double' | 'family' | 'balcony';
type RoomSort = 'recommended' | 'price_asc' | 'price_desc' | 'size_desc';

interface RoomsSectionProps {
  onSelectRoomForBooking: (room: RoomTypeDTO) => void;
  standalone?: boolean;
}

export function RoomsSection({ onSelectRoomForBooking, standalone = false }: RoomsSectionProps) {
  const {
    t,
    locale,
    dir,
    roomTypes,
    catalogLoading,
    catalogError,
    settings,
    checkIn,
    checkOut,
  } = useApp();
  const [filter, setFilter] = useState<RoomFilter>('all');
  const [sortBy, setSortBy] = useState<RoomSort>('recommended');
  const [activeRoom, setActiveRoom] = useState<RoomTypeDTO | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const nights = useMemo(() => {
    const start = new Date(`${checkIn}T00:00:00Z`).getTime();
    const end = new Date(`${checkOut}T00:00:00Z`).getTime();
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 1;
    return Math.round((end - start) / (1000 * 60 * 60 * 24));
  }, [checkIn, checkOut]);

  const filteredRooms = useMemo(() => {
    const base = roomTypes.filter((room) => {
      if (filter === 'single') return room.capacity === 1;
      if (filter === 'double') return room.capacity === 2;
      if (filter === 'family') return room.capacity >= 3;
      if (filter === 'balcony') return room.hasBalcony;
      return true;
    });
    if (sortBy === 'price_asc') {
      return [...base].sort(
        (a, b) => (a.effectivePriceUsd ?? a.basePriceUsd) - (b.effectivePriceUsd ?? b.basePriceUsd),
      );
    }
    if (sortBy === 'price_desc') {
      return [...base].sort(
        (a, b) => (b.effectivePriceUsd ?? b.basePriceUsd) - (a.effectivePriceUsd ?? a.basePriceUsd),
      );
    }
    if (sortBy === 'size_desc') {
      return [...base].sort((a, b) => b.sizeM2 - a.sizeM2);
    }
    return base;
  }, [roomTypes, filter, sortBy]);

  const compareRoomsList = useMemo(
    () => roomTypes.filter((r) => compareIds.includes(r.id)),
    [roomTypes, compareIds],
  );

  const unionAmenities = useMemo(() => {
    const map = new Map<string, AmenityDTO>();
    for (const room of compareRoomsList) {
      for (const am of room.amenities) {
        if (!map.has(am.code)) {
          map.set(am.code, am);
        }
      }
    }
    return Array.from(map.values());
  }, [compareRoomsList]);

  const maxComparedSize = useMemo(
    () => Math.max(0, ...compareRoomsList.map((r) => r.sizeM2)),
    [compareRoomsList],
  );

  const toggleCompare = (roomId: number) => {
    setCompareIds((prev) => {
      if (prev.includes(roomId)) return prev.filter((id) => id !== roomId);
      if (prev.length >= 3) return [...prev.slice(1), roomId];
      return [...prev, roomId];
    });
  };

  const ArrowIcon = dir === 'rtl' ? ArrowLeft : ArrowRight;

  return (
    <section
      id="rooms"
      className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${
        standalone ? 'pt-24 pb-20' : 'py-16 sm:py-20'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-stone-200 dark:border-zinc-800 pb-6">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
            {t.sections.roomsTitle}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-stone-600 dark:text-stone-400 max-w-2xl">
            {t.sections.roomsSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <SegmentedTabs<RoomFilter>
            value={filter}
            onChange={setFilter}
            items={[
              { value: 'all', label: t.sections.filterAll },
              { value: 'single', label: t.sections.filterSingle },
              { value: 'double', label: t.sections.filterDouble },
              { value: 'family', label: t.sections.filterFamily },
              { value: 'balcony', label: t.sections.filterBalcony },
            ]}
          />

          <Dropdown<RoomSort>
            size="sm"
            align="end"
            value={sortBy}
            onChange={setSortBy}
            options={[
              { value: 'recommended', label: t.sections.sortRecommended },
              { value: 'price_asc', label: t.sections.sortPriceAsc },
              { value: 'price_desc', label: t.sections.sortPriceDesc },
              { value: 'size_desc', label: t.sections.sortSizeDesc },
            ]}
            ariaLabel="Sort rooms"
          />

          {compareIds.length >= 2 && (
            <Button variant="secondary" size="sm" onClick={() => setCompareOpen(true)}>
              <Scale className="w-3.5 h-3.5" />
              <span>
                {t.sections.compareSelected} ({compareIds.length})
              </span>
            </Button>
          )}

          {(filter !== 'all' || sortBy !== 'recommended' || compareIds.length > 0) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setFilter('all');
                setSortBy('recommended');
                setCompareIds([]);
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.documents.resetFilters}</span>
            </Button>
          )}
        </div>
      </div>

      {catalogError && (
        <div className="mt-6 p-4 rounded-lg border border-red-300 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-sm text-red-800 dark:text-red-200">
          {catalogError}
        </div>
      )}

      {catalogLoading ? (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <SurfaceCard key={idx} className="overflow-hidden animate-pulse">
              <div className="aspect-[4/3] bg-stone-200 dark:bg-zinc-800" />
              <div className="p-5 space-y-3">
                <div className="h-5 bg-stone-200 dark:bg-zinc-800 rounded w-3/4" />
                <div className="h-4 bg-stone-200 dark:bg-zinc-800 rounded w-1/2" />
                <div className="h-10 bg-stone-200 dark:bg-zinc-800 rounded w-full" />
              </div>
            </SurfaceCard>
          ))}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRooms.map((room, index) => {
            const nightly = room.effectivePriceUsd ?? room.basePriceUsd;
            const hasSeasonalDiscount = nightly !== room.basePriceUsd;
            const availableCount = room.availableRoomsCount ?? 0;
            const isCompared = compareIds.includes(room.id);

            return (
              <motion.article
                key={room.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.2) }}
                className="group rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden bg-stone-100 dark:bg-zinc-800">
                    <SafeImage
                      src={room.imageUrl}
                      alt={pickLocalized(room.name, locale)}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                        {pickLocalized(room.name, locale)}
                      </h3>
                      <div className="text-end shrink-0 tabular-nums">
                        {hasSeasonalDiscount && (
                          <span className="block text-[11px] line-through text-stone-400">
                            ${room.basePriceUsd}
                          </span>
                        )}
                        <span className="text-lg font-semibold text-amber-800 dark:text-amber-400">
                          ${nightly}
                        </span>
                        <span className="block text-[11px] text-stone-500 dark:text-stone-400">
                          {t.sections.perNight}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                      <span>
                        {room.sizeM2} {t.common.sqm}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {room.capacity} {t.common.guestsUnit}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{pickLocalized(room.bedConfig, locale)}</span>
                      {room.hasBalcony && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{t.sections.filterBalcony}</span>
                        </>
                      )}
                    </div>

                    <p className="mt-3 text-sm text-stone-600 dark:text-stone-300 line-clamp-2 leading-relaxed">
                      {pickLocalized(room.description, locale)}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-stone-100 dark:border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span
                      className={`font-medium ${
                        availableCount > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-700 dark:text-red-400'
                      }`}
                    >
                      {availableCount > 0
                        ? `${availableCount} ${t.sections.availableLeft}`
                        : t.sections.soldOut}
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleCompare(room.id)}
                      className={`inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        isCompared
                          ? 'text-amber-800 dark:text-amber-400 font-semibold'
                          : 'text-stone-500 hover:text-stone-900 dark:hover:text-stone-200'
                      }`}
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>{isCompared ? '✓ ' : ''}{t.sections.compareRooms}</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => setActiveRoom(room)}>
                      {t.sections.viewDetails}
                    </Button>
                    <Button
                      size="sm"
                      disabled={availableCount === 0}
                      onClick={() => onSelectRoomForBooking(room)}
                    >
                      {t.sections.selectRoom}
                    </Button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {compareRoomsList.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2 }}
            className="mt-8 rounded-xl border border-amber-700/30 bg-amber-50/70 dark:bg-amber-950/20 p-4 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-300">
                <Scale className="w-4 h-4" />
                <span>{t.sections.compareRooms} ({compareRoomsList.length}/3)</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {compareRoomsList.map((rm) => (
                  <span
                    key={rm.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-stone-800 dark:text-stone-200"
                  >
                    <span>{pickLocalized(rm.name, locale)}</span>
                    <button
                      type="button"
                      onClick={() => toggleCompare(rm.id)}
                      className="text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
                      aria-label={`Remove ${pickLocalized(rm.name, locale)}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
              {compareRoomsList.length < 2 && (
                <span className="text-xs text-stone-600 dark:text-stone-400">
                  {t.documents.compareLimitHint}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setCompareIds([])}>
                {t.documents.clearCompare}
              </Button>
              <Button
                size="sm"
                disabled={compareRoomsList.length < 2}
                onClick={() => setCompareOpen(true)}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>
                  {t.sections.compareSelected} ({compareRoomsList.length})
                </span>
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Modal
        open={Boolean(activeRoom)}
        onClose={() => setActiveRoom(null)}
        title={activeRoom ? pickLocalized(activeRoom.name, locale) : undefined}
        subtitle={
          activeRoom
            ? `${activeRoom.sizeM2} ${t.common.sqm} · ${activeRoom.capacity} ${t.common.guestsUnit} · ${pickLocalized(activeRoom.bedConfig, locale)}`
            : undefined
        }
        maxWidthClass="max-w-4xl"
      >
        {activeRoom && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="aspect-[16/10] rounded-lg overflow-hidden bg-stone-100 dark:bg-zinc-800">
                <SafeImage
                  src={activeRoom.imageUrl}
                  alt={pickLocalized(activeRoom.name, locale)}
                  className="w-full h-full object-cover"
                />
              </div>

              <div>
                <h4 className="text-base font-semibold text-stone-900 dark:text-stone-100 mb-2">
                  {t.sections.viewDetails}
                </h4>
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {pickLocalized(activeRoom.description, locale)}
                </p>
              </div>

              <div>
                <h4 className="text-base font-semibold text-stone-900 dark:text-stone-100 mb-3">
                  {t.sections.facilitiesTitle}
                </h4>
                <div className="grid grid-cols-2 gap-2.5">
                  {activeRoom.amenities.map((am) => (
                    <div
                      key={am.id}
                      className="flex items-center gap-2.5 text-sm text-stone-700 dark:text-stone-300"
                    >
                      <FacilityIcon
                        name={am.icon}
                        className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0"
                      />
                      <span>{pickLocalized(am.name, locale)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:sticky lg:top-4 h-fit p-5 rounded-xl border border-stone-200 dark:border-zinc-800 bg-stone-50 dark:bg-zinc-950 space-y-4">
              <div className="border-b border-stone-200 dark:border-zinc-800 pb-4 space-y-1 tabular-nums">
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-semibold text-amber-800 dark:text-amber-400">
                    ${activeRoom.effectivePriceUsd ?? activeRoom.basePriceUsd}
                  </span>
                  <span className="text-xs text-stone-500 dark:text-stone-400">
                    {t.sections.perNight}
                  </span>
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  {nights} {t.booking.nights}: $
                  {Math.round(
                    (activeRoom.effectivePriceUsd ?? activeRoom.basePriceUsd) * nights * 100,
                  ) / 100}{' '}
                  ({checkIn} → {checkOut})
                </p>
              </div>

              <ul className="space-y-2 text-xs text-stone-600 dark:text-stone-400">
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    Check-in {settings?.checkInTime ?? '15:00'} · Check-out{' '}
                    {settings?.checkOutTime ?? '11:00'}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{t.hero.checkInOutNote}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{locale === 'ar' ? 'إلغاء مجاني قبل ٤٨ ساعة' : 'Free cancellation up to 48h prior'}</span>
                </li>
              </ul>

              <Button
                className="w-full"
                disabled={(activeRoom.availableRoomsCount ?? 0) === 0}
                onClick={() => {
                  const selected = activeRoom;
                  setActiveRoom(null);
                  onSelectRoomForBooking(selected);
                }}
              >
                <span>{t.sections.selectRoom}</span>
                <ArrowIcon className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={compareOpen && compareRoomsList.length >= 2}
        onClose={() => setCompareOpen(false)}
        title={t.sections.compareRooms}
        subtitle={`${checkIn} → ${checkOut} · ${nights} ${t.booking.nights}`}
        maxWidthClass="max-w-5xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm tabular-nums">
            <thead>
              <tr className="border-b border-stone-200 dark:border-zinc-800 align-top">
                <th className="w-44 py-3 pe-4 text-start text-xs font-semibold text-stone-500 dark:text-stone-400">
                  {t.sections.roomsTitle}
                </th>
                {compareRoomsList.map((r) => {
                  const nightly = r.effectivePriceUsd ?? r.basePriceUsd;
                  const stayTotal = Math.round(nightly * nights * 100) / 100;
                  const available = r.availableRoomsCount ?? 0;
                  return (
                    <th key={r.id} className="p-3 text-start align-top min-w-[180px]">
                      <div className="space-y-2.5">
                        <div className="aspect-[16/10] rounded-lg overflow-hidden bg-stone-100 dark:bg-zinc-800 relative">
                          <SafeImage
                            src={r.imageUrl}
                            alt={pickLocalized(r.name, locale)}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => toggleCompare(r.id)}
                            className="absolute top-1.5 end-1.5 p-1 rounded-md bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                            aria-label={`Remove ${pickLocalized(r.name, locale)}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div>
                          <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                            {pickLocalized(r.name, locale)}
                          </p>
                          <div className="mt-1 flex items-baseline gap-2">
                            <span className="text-lg font-semibold text-amber-800 dark:text-amber-400">
                              ${nightly}
                            </span>
                            <span className="text-xs font-normal text-stone-500 dark:text-stone-400">
                              {t.sections.perNight} · ${stayTotal} ({nights} {t.booking.nights})
                            </span>
                          </div>
                          <p
                            className={`text-[11px] font-medium mt-0.5 ${
                              available > 0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-700 dark:text-red-400'
                            }`}
                          >
                            {available > 0 ? `${available} ${t.sections.availableLeft}` : t.sections.soldOut}
                          </p>
                        </div>

                        <Button
                          size="sm"
                          className="w-full"
                          disabled={available === 0}
                          onClick={() => {
                            setCompareOpen(false);
                            onSelectRoomForBooking(r);
                          }}
                        >
                          {t.sections.selectRoom}
                        </Button>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-stone-100 dark:divide-zinc-800/80 text-xs sm:text-sm">
              <tr>
                <td className="py-3 pe-4 font-medium text-stone-600 dark:text-stone-400">
                  {t.common.sqm}
                </td>
                {compareRoomsList.map((r) => (
                  <td key={r.id} className="p-3 font-semibold">
                    <span
                      className={
                        r.sizeM2 === maxComparedSize && maxComparedSize > 0
                          ? 'text-amber-800 dark:text-amber-400'
                          : 'text-stone-900 dark:text-stone-100'
                      }
                    >
                      {r.sizeM2} {t.common.sqm}
                    </span>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-3 pe-4 font-medium text-stone-600 dark:text-stone-400">
                  {t.hero.guests}
                </td>
                {compareRoomsList.map((r) => (
                  <td key={r.id} className="p-3 text-stone-800 dark:text-stone-200">
                    {r.capacity} {t.common.guestsUnit}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-3 pe-4 font-medium text-stone-600 dark:text-stone-400">
                  Beds
                </td>
                {compareRoomsList.map((r) => (
                  <td key={r.id} className="p-3 text-stone-800 dark:text-stone-200">
                    {pickLocalized(r.bedConfig, locale)}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-3 pe-4 font-medium text-stone-600 dark:text-stone-400">
                  {t.documents.viewType}
                </td>
                {compareRoomsList.map((r) => (
                  <td key={r.id} className="p-3 text-stone-800 dark:text-stone-200">
                    {r.viewType}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-3 pe-4 font-medium text-stone-600 dark:text-stone-400">
                  {t.sections.filterBalcony}
                </td>
                {compareRoomsList.map((r) => (
                  <td key={r.id} className="p-3">
                    {r.hasBalcony ? (
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Minus className="w-4 h-4 text-stone-400" />
                    )}
                  </td>
                ))}
              </tr>

              {unionAmenities.length > 0 && (
                <tr className="bg-stone-50/90 dark:bg-zinc-950/60">
                  <td
                    colSpan={compareRoomsList.length + 1}
                    className="py-2.5 px-2 text-xs font-semibold text-stone-700 dark:text-stone-300"
                  >
                    {t.documents.amenitiesMatrix}
                  </td>
                </tr>
              )}

              {unionAmenities.map((am) => (
                <tr key={am.code}>
                  <td className="py-2.5 pe-4 text-stone-700 dark:text-stone-300">
                    <div className="flex items-center gap-2">
                      <FacilityIcon
                        name={am.icon}
                        className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0"
                      />
                      <span>{pickLocalized(am.name, locale)}</span>
                    </div>
                  </td>
                  {compareRoomsList.map((r) => {
                    const has = r.amenities.some((item) => item.code === am.code);
                    return (
                      <td key={r.id} className="p-2.5">
                        {has ? (
                          <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Minus className="w-4 h-4 text-stone-400" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </section>
  );
}
