// Локальное хранилище первого этапа. Интерфейс намеренно маленький,
// чтобы позже заменить его адаптером Supabase без переписывания сцены.
export const localHouseStore = {
  load(key) {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  },
  save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },
  clear(key) {
    localStorage.removeItem(key);
  }
};

// Контракт следующего этапа: Supabase RLS определяет владельца дома и права
// модератора, а подписка присылает свежий снимок при изменениях в общей базе.
// Здесь нет ключей или сетевого подключения — этап 1 остаётся полностью локальным.
export function createSupabaseHouseStore(client, homeId) {
  return {
    async load() {
      const { data, error } = await client.from('homes').select('payload').eq('id', homeId).single();
      if (error) throw error;
      return data?.payload ?? null;
    },
    async save(value) {
      const { error } = await client.from('homes').update({ payload: value }).eq('id', homeId);
      if (error) throw error;
    },
    subscribe(onChange) {
      return client.channel(`home:${homeId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'homes', filter: `id=eq.${homeId}` }, payload => onChange(payload.new?.payload))
        .subscribe();
    }
  };
}
