/* Watercolour backdrops, painted by compiler/paint. Each has a full base sheet and up to two transparent layers that drift and shift as you turn the model. */
const Scenes = (() => {
  const S = {
    sky: ['Blue sky', '#2f7fbb', 'drift slow', 'drift'],
    ocean: ['Sunset sea', '#2f7f96', 'sway', 'sway rev'],
    reef: ['Coral reef', '#2a7f98', '', 'bob'],
    pond: ['Lily pond', '#2f7d6b', 'sway', ''],
    hills: ['Meadow', '#4d8440', '', ''],
    blossom: ['Cherry blossom', '#b9557a', '', 'fall'],
    garden: ['Garden', '#3c7f62', 'sway', 'sway rev'],
    jungle: ['Treetops', '#4b8045', 'sway', ''],
    fuji: ['Mount Fuji', '#a94a44', 'drift slow', ''],
    mist: ['Misty peaks', '#6a62a0', '', 'drift slow'],
    autumn: ['Autumn woods', '#a35c27', '', ''],
    snow: ['Snowfall', '#4b74a8', '', 'fall'],
    night: ['Moonlit roofs', '#5a5f9e', '', ''],
    space: ['Among the stars', '#6d5aa8', '', null],
    table: ['Craft table', '#40806f', '', ''],
    plain: ['Plain wash', '#5574a0', null, null]
  };
  const all = Object.fromEntries(Object.entries(S).map(([k, [name, ui, mid, front]]) => [k, { name, ui, layers: [['base', '', 0], mid !== null && ['mid', mid, .35], front !== null && ['front', front, .8]].filter(Boolean) }]));
  const url = (id, l) => `scenes/${id}-${l}.webp`;
  return { all, url, thumb: id => url(id, 't') };
})();
