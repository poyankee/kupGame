/**
 * "Hangi birimle ölçülür?" için gerçek nesneler. Değerler YAKLAŞIKTIR (öğretmen kontrol etsin).
 * value + unit: uygun birim ve yaklaşık değer.
 */
import type { VolUnit } from '../core/units';

export interface RealObject { id: string; name: string; value: number; unit: VolUnit; note: string }

export const REAL_OBJECTS: RealObject[] = [
  { id: 'teaspoon', name: 'Çay kaşığı', value: 5, unit: 'mL', note: 'yaklaşık' },
  { id: 'teaglass', name: 'Çay bardağı', value: 100, unit: 'mL', note: 'yaklaşık' },
  { id: 'bottle', name: 'Küçük su şişesi', value: 500, unit: 'mL', note: 'yaklaşık' },
  { id: 'milk', name: 'Süt kutusu', value: 1, unit: 'L', note: 'yaklaşık' },
  { id: 'sugar', name: 'Kesme şeker', value: 2, unit: 'cm3', note: 'yaklaşık' },
  { id: 'shoebox', name: 'Ayakkabı kutusu', value: 8, unit: 'dm3', note: 'yaklaşık' },
  { id: 'bucket', name: 'Kova', value: 10, unit: 'L', note: 'yaklaşık' },
  { id: 'bathtub', name: 'Küvet', value: 200, unit: 'L', note: 'yaklaşık' },
  { id: 'fridge', name: 'Buzdolabı (iç hacim)', value: 300, unit: 'L', note: 'yaklaşık' },
  { id: 'classroom', name: 'Sınıf', value: 200, unit: 'm3', note: 'yaklaşık' },
  { id: 'pool', name: 'Olimpik yüzme havuzu', value: 2500, unit: 'm3', note: 'yaklaşık' },
];
