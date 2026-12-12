/* Map styles, categories, built-in quiz, OSM presets */

export const STYLES = {
  standard:  {name:"🌍 Standardowa (OSM)", url:"https://tile.openstreetmap.org/{z}/{x}/{y}.png",
              attr:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom:19},
  satelita:  {name:"🛰️ Satelita", url:"https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
              attr:"Tiles &copy; Esri", maxZoom:19},
  wysokosc:  {name:"⛰️ Wysokościowa", url:"https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
              attr:'&copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)', maxZoom:17},
  roslinnosc:{name:"🌿 Fizyczna (roślinność)", url:"https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}",
              attr:"Tiles &copy; Esri – Source: US National Park Service", maxZoom:8},
  granice:   {name:"🖤 Ciemna (rzeki i granice)", url:"https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
              attr:'&copy; <a href="https://carto.com/attributions">CARTO</a>', maxZoom:20, subdomains:"abcd"}
};

export const CAT_META = {
  miasto:  {label:"Miasta",         icon:"🏙️", tol:25},
  gora:    {label:"Góry i szczyty", icon:"🏔️", tol:20},
  rzeka:   {label:"Rzeki",          icon:"💧", tol:30},
  woda:    {label:"Jeziora i wody", icon:"🏞️", tol:25},
  region:  {label:"Regiony",        icon:"🌾", tol:60},
  inne:    {label:"Inne",           icon:"📍", tol:25}
};

export const GAME_MODES = {
  find:  {label:"🔍 Znajdź na mapie"},
  choice:{label:"🧠 Test wyboru"},
  type:  {label:"⌨️ Wpisz nazwę"}
};

export const TIMER_OPTS = [
  {v: 0,  label:"bez limitu"},
  {v: 15, label:"15 s"},
  {v: 30, label:"30 s"},
  {v: 60, label:"60 s"}
];

export const OSM_PRESETS = {
  miasta:  {label:"🏙️ Miasta i miasteczka", q:'node[place~"^(city|town)$"]', max:40},
  wsie:    {label:"🏘️ Wsie",                q:'node[place=village]', max:40},
  szczyty: {label:"🏔️ Szczyty górskie",      q:'node[natural=peak]', max:40},
  rzeki:   {label:"💧 Rzeki",                q:'way[waterway~"^(river|canal)$"]', max:25},
  jeziora: {label:"🏞️ Jeziora",              q:'way[natural=water][water~"^(lake|pond|reservoir)$"]', max:30},
  lasy:    {label:"🌲 Lasy",                 q:'way[landuse=forest]', max:20},
  stolice: {label:"🏛️ Stolice państw",       q:'relation[boundary=administrative][admin_level=2]["name:pl"]', max:15}
};

export const BUILTIN = {id:"builtin", name:"Na kartkówce – mapa Polski", icon:"🇵🇱", builtin:true, features:[
  {name:"Uznam", cat:"inne", type:"point", lat:53.86, lon:14.35, tol:26},
  {name:"Wolin", cat:"inne", type:"point", lat:53.94, lon:14.70, tol:26},
  {name:"Mierzeja Helska", cat:"inne", type:"point", lat:54.75, lon:18.58, tol:26},
  {name:"Mierzeja Wiślana", cat:"inne", type:"point", lat:54.35, lon:19.30, tol:26},
  {name:"Zatoka Pomorska", cat:"woda", type:"point", lat:54.45, lon:14.90, tol:30},
  {name:"Zatoka Gdańska", cat:"woda", type:"point", lat:54.50, lon:18.90, tol:30},
  {name:"Zalew Szczeciński", cat:"woda", type:"point", lat:53.78, lon:14.52, tol:26},
  {name:"Zalew Wiślany", cat:"woda", type:"point", lat:54.28, lon:19.30, tol:26},
  {name:"Pojezierze Pomorskie", cat:"region", type:"point", lat:53.50, lon:16.50, tol:48},
  {name:"Pojezierze Wielkopolskie", cat:"region", type:"point", lat:52.65, lon:17.30, tol:44},
  {name:"Pojezierze Mazurskie", cat:"region", type:"point", lat:53.85, lon:21.55, tol:48},
  {name:"Nizina Południowowielkopolska", cat:"region", type:"point", lat:51.50, lon:18.30, tol:50},
  {name:"Nizina Śląska", cat:"region", type:"point", lat:51.05, lon:17.20, tol:48},
  {name:"Nizina Mazowiecka", cat:"region", type:"point", lat:52.20, lon:21.00, tol:48},
  {name:"Nizina Podlaska", cat:"region", type:"point", lat:52.70, lon:22.60, tol:44},
  {name:"Polesie Lubelskie", cat:"region", type:"point", lat:51.40, lon:23.00, tol:40},
  {name:"Wyżyna Krakowsko-Częstochowska", cat:"region", type:"point", lat:50.45, lon:19.50, tol:44},
  {name:"Wyżyna Śląska", cat:"region", type:"point", lat:50.30, lon:19.00, tol:40},
  {name:"Wyżyna Lubelska", cat:"region", type:"point", lat:51.00, lon:22.50, tol:44},
  {name:"Roztocze", cat:"region", type:"point", lat:50.50, lon:23.30, tol:38},
  {name:"Wyżyna Kielecko-Sandomierska", cat:"region", type:"point", lat:50.80, lon:21.00, tol:46},
  {name:"Kotlina Sandomierska", cat:"region", type:"point", lat:50.40, lon:21.80, tol:46},
  {name:"Sudety", cat:"gora", type:"point", lat:50.55, lon:16.20, tol:40},
  {name:"Karkonosze", cat:"gora", type:"point", lat:50.76, lon:15.72, tol:26,
   fact:"Najwyższy szczyt to Śnieżka (1603 m n.p.m.). W Karkonoszach występują zręby o płaskich wierzchowinach."},
  {name:"Góry Stołowe", cat:"gora", type:"point", lat:50.50, lon:16.35, tol:26,
   fact:"Góry Stołowe mają bardzo płaskie szczyty, np. Szczeliniec Wielki."},
  {name:"Karpaty", cat:"gora", type:"point", lat:49.50, lon:20.60, tol:55},
  {name:"Tatry", cat:"gora", type:"point", lat:49.24, lon:20.00, tol:26},
  {name:"Pieniny", cat:"gora", type:"point", lat:49.42, lon:20.35, tol:24},
  {name:"Bieszczady", cat:"gora", type:"point", lat:49.22, lon:22.45, tol:28},
  {name:"Wisła", cat:"rzeka", type:"path", tol:30, path:[[49.65,19.00],[49.90,19.20],[50.05,19.94],[50.20,20.55],[50.40,21.10],[50.68,21.75],[51.42,21.97],[52.23,21.01],[52.40,20.30],[52.55,19.70],[52.65,19.07],[53.01,18.60],[53.48,18.76],[53.90,18.90],[54.35,18.80]]},
  {name:"Odra", cat:"rzeka", type:"path", tol:30, path:[[49.95,18.40],[50.10,18.20],[50.65,17.90],[50.90,17.50],[51.10,17.05],[51.60,16.40],[52.10,15.30],[52.35,14.58],[52.60,14.65],[53.40,14.60],[53.85,14.45]]},
  {name:"Warta", cat:"rzeka", type:"path", tol:30, path:[[50.45,19.40],[50.80,19.10],[51.60,18.70],[52.20,17.90],[52.41,16.93],[52.55,15.50],[52.60,14.70]]},
  {name:"Bug", cat:"rzeka", type:"path", tol:30, path:[[50.40,23.90],[51.00,23.60],[51.55,23.65],[52.00,23.70],[52.50,23.20],[52.40,22.65],[52.50,21.90],[52.55,21.10]]},
  {name:"Narew", cat:"rzeka", type:"path", tol:30, path:[[53.05,23.20],[53.00,22.80],[53.15,22.10],[53.10,21.60],[52.75,21.10],[52.55,21.20]]},
  {name:"Noteć", cat:"rzeka", type:"path", tol:28, path:[[52.90,17.80],[52.85,17.00],[52.75,16.20],[52.70,15.40]]},
  {name:"Nysa Łużycka", cat:"rzeka", type:"path", tol:28, path:[[50.90,14.82],[51.15,15.00],[51.55,14.73],[51.95,14.76]]},
  {name:"Pilica", cat:"rzeka", type:"path", tol:28, path:[[50.40,19.70],[50.80,20.20],[51.30,20.50],[51.75,21.20]]},
  {name:"San", cat:"rzeka", type:"path", tol:30, path:[[49.20,22.60],[49.50,22.40],[49.78,22.87],[50.00,22.50],[50.40,21.90],[50.55,21.85]]},
  {name:"Wieprz", cat:"rzeka", type:"path", tol:28, path:[[50.55,23.00],[50.90,22.90],[51.20,22.60],[51.60,21.90],[51.65,21.75]]},
  {name:"Bóbr", cat:"rzeka", type:"path", tol:28, path:[[50.85,15.95],[51.10,15.60],[51.26,15.55],[51.62,15.30],[52.00,14.85]]},
  {name:"Dunajec", cat:"rzeka", type:"path", tol:28, path:[[49.30,20.05],[49.55,20.30],[49.60,20.70],[49.90,20.60],[50.20,20.75]]},
  {name:"Biebrza", cat:"rzeka", type:"path", tol:28, path:[[53.95,23.40],[53.60,23.00],[53.30,22.40],[53.20,22.38]]},
  {name:"Nogat", cat:"rzeka", type:"path", tol:26, path:[[53.55,19.05],[53.85,19.20],[54.20,19.40],[54.30,19.35]]}
]};
