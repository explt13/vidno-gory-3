export const VISIBILITY = {
  yes: { label: 'Горы видно', short: 'видно' },
  partly: { label: 'Дымка', short: 'дымка' },
  no: { label: 'Гор не видно', short: 'не видно' },
};

export function formatDate(value) {
  return new Date(value).toLocaleString('ru-RU', {
    timeZone: 'Asia/Almaty',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}
