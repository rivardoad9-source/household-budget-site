// Line icons drawn for Copper Jar (24-unit grid, 1.8 stroke), used in the navigation.
const path = {
  overview: 'M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-5h-6v5H5a1 1 0 0 1-1-1z',
  budget: 'M4 6h16M4 12h10M4 18h6M17 15l3 3-3 3',
  transactions: 'M5 4h14v16l-3-2-2 2-2-2-2 2-2-2-3 2zM9 9h6M9 13h6',
  bills: 'M5 5h14v15H5zM5 9h14M9 3v4M15 3v4M9 13h2M13 13h2M9 16h2',
  jars: 'M8 3h8M9 3v3c-3 1-4 3-4 6v6a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-6c0-3-1-5-4-6V3M5 13h14',
  debt: 'M4 18l5-5 4 3 7-9M15 7h5v5',
  paycheck: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 12h.01M18 12h.01',
  reports: 'M5 20V10M10 20V4M15 20v-7M20 20v-4',
  guides: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14',
  settings: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
};

export const icon = (name) =>
  `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${path[name]}"/></svg>`;
