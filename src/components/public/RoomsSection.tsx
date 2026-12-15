import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Scale } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../../contexts/AppContext.tsx';
import { pickLocalized } from '../../i18n/translations.ts';
import type { RoomTypeDTO } from '../../types/hotel.ts';
import { FacilityIcon, SafeImage } from '../shared/FacilityIcon.tsx';
import {
  Button,
  DataTable,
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
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title={t.sections.compareRooms}
        maxWidthClass="max-w-4xl"
      >
        <DataTable
          rows={compareRoomsList}
          rowKey={(r) => r.id}
          columns={[
            {
              key: 'name',
              header: t.sections.roomsTitle,
              render: (r) => <span className="font-semibold">{pickLocalized(r.name, locale)}</span>,
            },
            {
              key: 'size',
              header: t.common.sqm,
              align: 'end',
              render: (r) => `${r.sizeM2} ${t.common.sqm}`,
            },
            {
              key: 'cap',
              header: t.hero.guests,
              align: 'end',
              render: (r) => `${r.capacity} ${t.common.guestsUnit}`,
            },
            {
              key: 'beds',
              header: 'Beds',
              render: (r) => pickLocalized(r.bedConfig, locale),
            },
            {
              key: 'balcony',
              header: t.sections.filterBalcony,
              render: (r) => (r.hasBalcony ? '✓' : '—'),
            },
            {
              key: 'rate',
              header: t.sections.perNight,
              align: 'end',
              render: (r) => (
                <span className="font-semibold text-amber-800 dark:text-amber-400">
                  ${r.effectivePriceUsd ?? r.basePriceUsd}
                </span>
              ),
            },
            {
              key: 'action',
              header: '',
              align: 'end',
              render: (r) => (
                <Button
                  size="sm"
                  disabled={(r.availableRoomsCount ?? 0) === 0}
                  onClick={() => {
                    setCompareOpen(false);
                    onSelectRoomForBooking(r);
                  }}
                >
                  {t.sections.selectRoom}
                </Button>
              ),
            },
          ]}
        />
      </Modal>
    </section>
  );
}
