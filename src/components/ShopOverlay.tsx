import { useState } from 'react';
import { ShoppingBag, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ITEMS, SHOP_ITEM_IDS } from '../data/items';
import { InventorySlot, ItemCategory } from '../types/game';

interface ShopOverlayProps {
  merchantName: string;
  gold: number;
  inventory: InventorySlot[];
  onBuy: (itemId: string, quantity?: number) => void;
  onClose: () => void;
}

type ShopFilter = 'all' | Extract<ItemCategory, 'capsule' | 'healing' | 'evolution'>;

const SHOP_TABS: Array<{ id: ShopFilter; label: string }> = [
  { id: 'all', label: 'All Items' },
  { id: 'capsule', label: 'Poké Balls' },
  { id: 'healing', label: 'Healing & Berries' },
  { id: 'evolution', label: 'Stones & Rare' },
];

export function ShopOverlay({ merchantName, gold, inventory, onBuy, onClose }: ShopOverlayProps) {
  const [filter, setFilter] = useState<ShopFilter>('all');
  const getQty = (id: string) => inventory.find((s) => s.itemId === id)?.quantity ?? 0;

  const filteredIds = SHOP_ITEM_IDS.filter((id) => {
    const item = ITEMS[id];
    if (!item) return false;
    return filter === 'all' ? true : item.category === filter;
  });

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/88 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-slate-900 border border-sky-500/40 rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-sky-950 via-slate-950 to-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4 text-sky-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-lg text-slate-50 truncate">{merchantName}</h2>
              <p className="text-xs text-slate-400">Poké Balls, Potions, Berries, Evolution Stones & Rare Candies.</p>
            </div>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <span className="font-mono-num text-sm font-bold text-amber-300">{gold.toLocaleString()} G</span>
            <button
              onClick={onClose}
              aria-label="Close Shop"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-5 py-2.5 bg-slate-950/70 border-b border-slate-800 overflow-x-auto">
          {SHOP_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setFilter(tab.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold whitespace-nowrap cursor-pointer transition-colors ${
                filter === tab.id
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto">
          {filteredIds.map((id) => {
            const item = ITEMS[id];
            const canAfford1 = gold >= item.price;
            const canAfford5 = gold >= item.price * 5;
            return (
              <div
                key={id}
                className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 mt-1 border border-white/30"
                    style={{ backgroundColor: item.color }}
                  />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-slate-100">
                      {item.name}{' '}
                      <span className="font-mono-num text-xs font-normal text-slate-400">
                        (Bag: {getQty(id)})
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{item.description}</div>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    disabled={!canAfford5}
                    onClick={() => {
                      soundEngine.playUiClick();
                      onBuy(id, 5);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:bg-slate-900 disabled:text-slate-600 text-sky-300 font-mono-num font-bold text-[11px] cursor-pointer"
                  >
                    ×5 ({(item.price * 5).toLocaleString()}G)
                  </button>
                  <button
                    disabled={!canAfford1}
                    onClick={() => {
                      soundEngine.playUiClick();
                      onBuy(id, 1);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-mono-num font-bold text-xs cursor-pointer shrink-0"
                  >
                    {item.price} G
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

