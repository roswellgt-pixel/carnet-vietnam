// Données de départ : villes et sites types du Vietnam.
// Les coordonnées sont celles des entrées principales (vérifiez/ajustez dans l'appli en déplaçant le repère si besoin).
// vi = nom en vietnamien à montrer aux gens / chauffeurs ; viAddr = adresse en vietnamien.

export const CATEGORIES = {
  incontournable: { label: 'Incontournable', icon: 'star' },
  temple: { label: 'Temple / pagode', icon: 'flower-2' },
  musee: { label: 'Musée / histoire', icon: 'landmark' },
  marche: { label: 'Marché / shopping', icon: 'shopping-bag' },
  quartier: { label: 'Quartier / balade', icon: 'footprints' },
  nature: { label: 'Nature / excursion', icon: 'trees' },
  vue: { label: 'Point de vue', icon: 'binoculars' },
  plage: { label: 'Plage', icon: 'tree-palm' },
  food: { label: 'Manger / boire', icon: 'utensils' },
  spectacle: { label: 'Spectacle', icon: 'drama' },
  transport: { label: 'Gare / aéroport / bus', icon: 'train-front' },
  hotel: { label: 'Hébergement', icon: 'bed-double' },
  autre: { label: 'Autre', icon: 'map-pin' },
};

export const AIRPORTS = {
  HAN: { name: 'Hanoï – Nội Bài', lat: 21.2187, lng: 105.8042 },
  SGN: { name: 'Hô Chi Minh-Ville – Tân Sơn Nhất', lat: 10.8188, lng: 106.6519 },
  DAD: { name: 'Da Nang', lat: 16.0439, lng: 108.1994 },
  HUI: { name: 'Huế – Phú Bài', lat: 16.4015, lng: 107.7026 },
  CXR: { name: 'Nha Trang – Cam Ranh', lat: 11.9982, lng: 109.2194 },
  PQC: { name: 'Phú Quốc', lat: 10.1698, lng: 103.9931 },
  DLI: { name: 'Đà Lạt – Liên Khương', lat: 11.7500, lng: 108.3670 },
  VCA: { name: 'Cần Thơ', lat: 10.0851, lng: 105.7117 },
  HPH: { name: 'Hải Phòng – Cát Bi', lat: 20.8194, lng: 106.7250 },
  VDO: { name: 'Hạ Long – Vân Đồn', lat: 21.1178, lng: 107.4144 },
  DIN: { name: 'Điện Biên Phủ', lat: 21.3975, lng: 103.0078 },
  CDG: { name: 'Paris – Charles de Gaulle', lat: 49.0097, lng: 2.5479 },
  ORY: { name: 'Paris – Orly', lat: 48.7262, lng: 2.3652 },
  LYS: { name: 'Lyon', lat: 45.7256, lng: 5.0811 },
  NCE: { name: 'Nice', lat: 43.6584, lng: 7.2159 },
  MRS: { name: 'Marseille', lat: 43.4393, lng: 5.2214 },
  BRU: { name: 'Bruxelles', lat: 50.9010, lng: 4.4856 },
  GVA: { name: 'Genève', lat: 46.2381, lng: 6.1090 },
  FRA: { name: 'Francfort', lat: 50.0379, lng: 8.5622 },
  AMS: { name: 'Amsterdam', lat: 52.3105, lng: 4.7683 },
  IST: { name: 'Istanbul', lat: 41.2753, lng: 28.7519 },
  DOH: { name: 'Doha', lat: 25.2731, lng: 51.6081 },
  DXB: { name: 'Dubaï', lat: 25.2532, lng: 55.3657 },
  BKK: { name: 'Bangkok – Suvarnabhumi', lat: 13.6900, lng: 100.7501 },
  SIN: { name: 'Singapour – Changi', lat: 1.3644, lng: 103.9915 },
  HKG: { name: 'Hong Kong', lat: 22.3080, lng: 113.9185 },
  KUL: { name: 'Kuala Lumpur', lat: 2.7456, lng: 101.7072 },
  ICN: { name: 'Séoul – Incheon', lat: 37.4602, lng: 126.4407 },
  TPE: { name: 'Taipei – Taoyuan', lat: 25.0797, lng: 121.2342 },
  CAN: { name: 'Canton', lat: 23.3924, lng: 113.2988 },
  REP: { name: 'Siem Reap', lat: 13.3667, lng: 104.2214 },
  PNH: { name: 'Phnom Penh', lat: 11.5466, lng: 104.8441 },
  VTE: { name: 'Vientiane', lat: 17.9883, lng: 102.5633 },
  LPQ: { name: 'Luang Prabang', lat: 19.8973, lng: 102.1607 },
};

export const CITIES = [
  { id: 'hanoi', name: 'Hanoï', vi: 'Hà Nội', lat: 21.0285, lng: 105.8500, zoom: 14 },
  { id: 'halong', name: 'Baie d’Along', vi: 'Vịnh Hạ Long', lat: 20.9500, lng: 107.0500, zoom: 11 },
  { id: 'ninhbinh', name: 'Ninh Binh', vi: 'Ninh Bình', lat: 20.2400, lng: 105.9200, zoom: 12 },
  { id: 'sapa', name: 'Sapa', vi: 'Sa Pa', lat: 22.3363, lng: 103.8438, zoom: 14 },
  { id: 'hue', name: 'Hué', vi: 'Huế', lat: 16.4637, lng: 107.5909, zoom: 13 },
  { id: 'danang', name: 'Da Nang', vi: 'Đà Nẵng', lat: 16.0544, lng: 108.2022, zoom: 13 },
  { id: 'hoian', name: 'Hội An', vi: 'Hội An', lat: 15.8801, lng: 108.3380, zoom: 15 },
  { id: 'hcmc', name: 'Hô Chi Minh-Ville', vi: 'TP. Hồ Chí Minh (Sài Gòn)', lat: 10.7769, lng: 106.7009, zoom: 14 },
  { id: 'mekong', name: 'Delta du Mékong (Cần Thơ)', vi: 'Cần Thơ', lat: 10.0340, lng: 105.7880, zoom: 13 },
  { id: 'phuquoc', name: 'Phú Quốc', vi: 'Phú Quốc', lat: 10.2270, lng: 103.9640, zoom: 12 },
];

const P = (cityId, name, vi, lat, lng, cat, desc, tips = '', viAddr = '') => ({ cityId, name, vi, lat, lng, cat, desc, tips, viAddr });

export const PLACES = [
  // ---------- HANOÏ ----------
  P('hanoi', 'Lac Hoàn Kiếm & pont Thê Húc', 'Hồ Hoàn Kiếm – Cầu Thê Húc', 21.0287, 105.8524, 'incontournable',
    'Le cœur de Hanoï. Le pont rouge Thê Húc mène au temple Ngọc Sơn. Le week-end, les rues autour deviennent piétonnes le soir.',
    'Entrée du temple ~30 000 VND. Venez tôt le matin (tai-chi) ou le vendredi-dimanche soir (rues piétonnes).', 'Hồ Hoàn Kiếm, quận Hoàn Kiếm, Hà Nội'),
  P('hanoi', 'Vieux quartier (36 rues)', 'Phố cổ Hà Nội', 21.0340, 105.8500, 'quartier',
    'Dédale de rues commerçantes, chacune spécialisée historiquement (rue de la soie, des herbes…). Street-food partout.',
    'Attention aux scooters : traversez lentement et à vitesse constante, sans courir.', 'Phố cổ, quận Hoàn Kiếm, Hà Nội'),
  P('hanoi', 'Temple de la Littérature', 'Văn Miếu – Quốc Tử Giám', 21.0293, 105.8355, 'temple',
    'Première université du Vietnam (1076), dédiée à Confucius. Cours, stèles des docteurs sur des tortues.',
    'Entrée ~70 000 VND. Épaules et genoux couverts. Ouvert ~8h–17h.', '58 Quốc Tử Giám, Văn Miếu, Đống Đa, Hà Nội'),
  P('hanoi', 'Mausolée de Hô Chi Minh', 'Lăng Chủ tịch Hồ Chí Minh', 21.0368, 105.8346, 'musee',
    'Monumental mausolée sur la place Ba Đình. À côté : la maison sur pilotis et la pagode au Pilier unique.',
    'Ouvert le matin seulement (≈7h30–10h30), fermé lundi et vendredi. Tenue correcte, silence, pas de photo à l’intérieur.', 'Số 2 Hùng Vương, Ba Đình, Hà Nội'),
  P('hanoi', 'Pagode au Pilier unique', 'Chùa Một Cột', 21.0359, 105.8336, 'temple',
    'Petite pagode en forme de lotus sur un pilier, symbole de Hanoï, juste derrière le mausolée.', 'Gratuit. À combiner avec le mausolée.', 'Chùa Một Cột, Đội Cấn, Ba Đình, Hà Nội'),
  P('hanoi', 'Cathédrale Saint-Joseph', 'Nhà thờ Lớn Hà Nội', 21.0287, 105.8489, 'incontournable',
    'Cathédrale néo-gothique de 1886. Autour : cafés et le fameux thé citron (trà chanh).', '', '40 Nhà Chung, Hàng Trống, Hoàn Kiếm, Hà Nội'),
  P('hanoi', 'Prison Hỏa Lò', 'Di tích Nhà tù Hỏa Lò', 21.0253, 105.8466, 'musee',
    'Ancienne prison coloniale française, puis « Hanoi Hilton » des pilotes américains. Très bon audioguide.',
    'Entrée ~50 000 VND, audioguide en français disponible.', '1 Hỏa Lò, Trần Hưng Đạo, Hoàn Kiếm, Hà Nội'),
  P('hanoi', 'Train Street', 'Phố đường tàu (Phùng Hưng)', 21.0306, 105.8442, 'quartier',
    'Ruelle où le train passe à quelques centimètres des maisons et cafés.',
    'Accès parfois restreint par la police : renseignez-vous sur les horaires du train auprès des cafés.', 'Ngõ 224 Lê Duẩn / Phùng Hưng, Hà Nội'),
  P('hanoi', 'Théâtre de marionnettes sur l’eau Thăng Long', 'Nhà hát Múa rối nước Thăng Long', 21.0318, 105.8535, 'spectacle',
    'Spectacle traditionnel unique (≈50 min) avec musique live.', 'Réservez la veille, plusieurs séances par soir.', '57B Đinh Tiên Hoàng, Hoàn Kiếm, Hà Nội'),
  P('hanoi', 'Pagode Trấn Quốc', 'Chùa Trấn Quốc', 21.0480, 105.8368, 'temple',
    'Plus ancienne pagode de Hanoï, sur une presqu’île du lac de l’Ouest. Magnifique au coucher du soleil.', 'Gratuit, tenue correcte.', 'Thanh Niên, Yên Phụ, Tây Hồ, Hà Nội'),
  P('hanoi', 'Marché Đồng Xuân', 'Chợ Đồng Xuân', 21.0381, 105.8495, 'marche',
    'Le grand marché couvert du vieux quartier. Marché de nuit le week-end dans la rue Hàng Đào.', '', 'Đồng Xuân, Hoàn Kiếm, Hà Nội'),
  P('hanoi', 'Pont Long Biên', 'Cầu Long Biên', 21.0433, 105.8597, 'vue',
    'Pont métallique de 1902 (époque Eiffel) sur le fleuve Rouge, traversable à pied.', 'Joli au coucher du soleil, restez sur le trottoir piéton.', 'Cầu Long Biên, Hà Nội'),
  P('hanoi', 'Gare de Hanoï (trains de nuit)', 'Ga Hà Nội', 21.0245, 105.8412, 'transport',
    'Gare principale (trains vers Hué, Da Nang, Saigon). Les trains pour Lào Cai/Sapa partent souvent du côté arrière (Ga Trần Quý Cáp).',
    'Arrivez 30 min avant. Vérifiez sur le billet si départ « Ga Hà Nội » (120 Lê Duẩn) ou « Ga Trần Quý Cáp » (rue Trần Quý Cáp).', '120 Lê Duẩn, Cửa Nam, Hoàn Kiếm, Hà Nội'),
  P('hanoi', 'Aéroport Nội Bài', 'Sân bay Quốc tế Nội Bài', 21.2187, 105.8042, 'transport',
    'Aéroport international (~45 min du centre). Terminal T1 = vols intérieurs, T2 = international.',
    'Grab ~250-350 000 VND vers le centre ; bus 86 (orange) vers la gare/vieux quartier.', 'Sân bay Nội Bài, Sóc Sơn, Hà Nội'),

  // ---------- BAIE D'ALONG ----------
  P('halong', 'Port international de Tuần Châu', 'Cảng tàu khách Quốc tế Tuần Châu', 20.9286, 106.9880, 'transport',
    'Principal point d’embarquement des croisières dans la baie.', 'Votre agence indique le port exact : Tuần Châu ou Bãi Cháy / Lan Hạ (Cát Bà).', 'Tuần Châu, TP. Hạ Long, Quảng Ninh'),
  P('halong', 'Grotte Sửng Sốt', 'Hang Sửng Sốt', 20.8566, 107.0919, 'nature',
    'La plus grande grotte de la baie, sur l’île Bồ Hòn, visitée par la plupart des croisières.', 'Prévoir de bonnes chaussures, beaucoup de marches.', 'Đảo Bồ Hòn, Vịnh Hạ Long'),
  P('halong', 'Île Ti Tốp (point de vue)', 'Đảo Ti Tốp', 20.8575, 107.0806, 'vue',
    'Petite plage et escalier vers un sommet avec vue panoramique sur la baie.', '~400 marches, y aller tôt pour éviter la foule.', 'Đảo Ti Tốp, Vịnh Hạ Long'),
  P('halong', 'Baie de Lan Hạ (Cát Bà)', 'Vịnh Lan Hạ', 20.7600, 107.0800, 'nature',
    'Alternative plus calme à la baie d’Along : kayak, plages, villages flottants.', 'Accès via l’île de Cát Bà.', 'Vịnh Lan Hạ, Cát Hải, Hải Phòng'),

  // ---------- NINH BINH ----------
  P('ninhbinh', 'Tràng An (barque dans les grottes)', 'Khu du lịch Tràng An', 20.2547, 105.8920, 'incontournable',
    'Balade en barque de 2-3 h entre pitons karstiques et grottes (UNESCO).', 'Billet ~250 000 VND/pers., barque de 4 personnes. Crème solaire + chapeau.', 'Tràng An, Trường Yên, Hoa Lư, Ninh Bình'),
  P('ninhbinh', 'Grotte de Múa (Hang Múa)', 'Hang Múa', 20.2302, 105.9346, 'vue',
    '~500 marches vers un dragon de pierre et LA vue sur les rizières de Tam Cốc.', 'Montez au coucher du soleil, prenez de l’eau.', 'Hang Múa, Ninh Xuân, Hoa Lư, Ninh Bình'),
  P('ninhbinh', 'Tam Cốc', 'Tam Cốc – Bích Động', 20.2155, 105.9367, 'nature',
    'Barque à rames (souvent avec les pieds !) au milieu des rizières et de trois grottes.', 'Rizières dorées fin mai–juin.', 'Tam Cốc, Ninh Hải, Hoa Lư, Ninh Bình'),
  P('ninhbinh', 'Pagode Bái Đính', 'Chùa Bái Đính', 20.2753, 105.8648, 'temple',
    'Immense complexe bouddhiste moderne, galeries de 500 arhats.', 'Navette électrique depuis le parking (payante).', 'Chùa Bái Đính, Gia Sinh, Gia Viễn, Ninh Bình'),
  P('ninhbinh', 'Ancienne capitale Hoa Lư', 'Cố đô Hoa Lư', 20.2861, 105.9058, 'musee',
    'Temples des rois Đinh et Lê, capitale du Vietnam au Xe siècle.', '', 'Trường Yên, Hoa Lư, Ninh Bình'),

  // ---------- SAPA ----------
  P('sapa', 'Église de pierre de Sapa', 'Nhà thờ Đá Sa Pa', 22.3364, 103.8438, 'incontournable', 'Église française de 1895 au centre-ville, point de repère de Sapa.', '', 'Nhà thờ Đá, TT. Sa Pa, Lào Cai'),
  P('sapa', 'Village de Cát Cát', 'Bản Cát Cát', 22.3290, 103.8320, 'quartier', 'Village H’mong à 2 km du centre, descente à pied, cascade.', 'Entrée payante ; remonter en moto-taxi si fatigué.', 'Bản Cát Cát, San Sả Hồ, Sa Pa, Lào Cai'),
  P('sapa', 'Funiculaire & téléphérique du Fansipan', 'Cáp treo Fansipan (Sun World)', 22.3365, 103.8429, 'vue', 'Le « toit de l’Indochine » (3 143 m). Le funiculaire part du centre (Sun Plaza).', 'Vérifiez la météo : au sommet il fait froid et souvent brumeux.', 'Ga tàu hỏa leo núi Mường Hoa, Sun Plaza, Sa Pa'),
  P('sapa', 'Vallée de Mường Hoa (rizières)', 'Thung lũng Mường Hoa', 22.3000, 103.8800, 'nature', 'Trek dans les rizières en terrasses vers Lao Chải et Tả Van.', 'Prenez un guide local (les femmes H’mong proposent des treks).', 'Lao Chải – Tả Van, Sa Pa'),

  // ---------- HUÉ ----------
  P('hue', 'Cité impériale', 'Đại Nội Huế (Hoàng thành)', 16.4698, 107.5786, 'incontournable', 'Citadelle des empereurs Nguyễn (UNESCO). Comptez une demi-journée.', 'Entrée ~200 000 VND. Ouverte aussi en soirée certains jours.', 'Đại Nội, Thuận Hòa, TP. Huế'),
  P('hue', 'Pagode Thiên Mụ', 'Chùa Thiên Mụ', 16.4534, 107.5446, 'temple', 'Tour octogonale de 7 étages sur la rivière des Parfums.', 'Accessible en bateau-dragon depuis le centre.', 'Kim Long, TP. Huế'),
  P('hue', 'Tombeau de Khải Định', 'Lăng Khải Định', 16.3990, 107.5904, 'musee', 'Le plus baroque des tombeaux impériaux, mosaïques de verre et porcelaine.', '', 'Thủy Bằng, Hương Thủy, TP. Huế'),
  P('hue', 'Tombeau de Tự Đức', 'Lăng Tự Đức', 16.4339, 107.5651, 'musee', 'Tombeau-jardin romantique avec lac et pavillons.', '', 'Thủy Xuân, TP. Huế'),
  P('hue', 'Marché Đông Ba', 'Chợ Đông Ba', 16.4723, 107.5889, 'marche', 'Grand marché au bord de la rivière, spécialités de Huế (bún bò Huế).', '', '2 Trần Hưng Đạo, TP. Huế'),
  P('hue', 'Gare de Huế', 'Ga Huế', 16.4566, 107.5776, 'transport', 'Gare de la ligne Nord-Sud. Le tronçon Huế–Da Nang (col des Nuages) est superbe.', '', '2 Bùi Thị Xuân, TP. Huế'),

  // ---------- DA NANG ----------
  P('danang', 'Pont du Dragon', 'Cầu Rồng', 16.0612, 108.2272, 'incontournable', 'Le dragon crache du feu et de l’eau le week-end à 21h.', 'Samedi et dimanche 21h, côté est du pont.', 'Cầu Rồng, Đà Nẵng'),
  P('danang', 'Plage de Mỹ Khê', 'Bãi biển Mỹ Khê', 16.0544, 108.2478, 'plage', 'Longue plage urbaine, baignade surveillée.', '', 'Võ Nguyên Giáp, Sơn Trà, Đà Nẵng'),
  P('danang', 'Montagnes de Marbre', 'Ngũ Hành Sơn', 16.0036, 108.2635, 'nature', 'Cinq collines de marbre avec grottes-pagodes et vue sur la mer.', 'Ascenseur possible pour monter.', 'Ngũ Hành Sơn, Đà Nẵng'),
  P('danang', 'Bà Nà Hills – Golden Bridge', 'Bà Nà Hills – Cầu Vàng', 15.9950, 107.9960, 'vue', 'Le pont tenu par deux mains géantes, accès par téléphérique.', 'Billet cher (~900 000 VND) ; y aller dès l’ouverture.', 'Hòa Ninh, Hòa Vang, Đà Nẵng'),
  P('danang', 'Pagode Linh Ứng (Lady Buddha)', 'Chùa Linh Ứng Sơn Trà', 16.1003, 108.2779, 'temple', 'Statue blanche de 67 m sur la péninsule de Sơn Trà.', '', 'Hoàng Sa, Sơn Trà, Đà Nẵng'),
  P('danang', 'Gare de Da Nang', 'Ga Đà Nẵng', 16.0717, 108.2092, 'transport', 'Gare de la ligne Nord-Sud.', '', '791 Hải Phòng, Thanh Khê, Đà Nẵng'),
  P('danang', 'Aéroport de Da Nang', 'Sân bay Quốc tế Đà Nẵng', 16.0439, 108.1994, 'transport', 'À 10 min du centre. Hội An à ~45 min en Grab.', '', 'Sân bay Đà Nẵng, Hải Châu, Đà Nẵng'),

  // ---------- HỘI AN ----------
  P('hoian', 'Pont couvert japonais', 'Chùa Cầu Hội An', 15.8771, 108.3260, 'incontournable', 'Symbole de Hội An (XVIIe s.).', 'Le billet de la vieille ville (~120 000 VND) donne accès à 5 sites.', 'Nguyễn Thị Minh Khai, Minh An, Hội An'),
  P('hoian', 'Vieille ville & lanternes', 'Phố cổ Hội An', 15.8775, 108.3285, 'quartier', 'Maisons de marchands, lanternes le soir, lanternes flottantes sur la rivière.', 'Le soir la vieille ville est piétonne. Lanternes sur l’eau ~ 20 000 VND.', 'Phố cổ, Minh An, Hội An'),
  P('hoian', 'Marché central de Hội An', 'Chợ Hội An', 15.8767, 108.3310, 'marche', 'Marché et stands de cuisine : cao lầu, bánh mì Phượng pas loin.', '', 'Trần Phú / Bạch Đằng, Minh An, Hội An'),
  P('hoian', 'Assemblée de Phúc Kiến', 'Hội quán Phúc Kiến', 15.8778, 108.3297, 'temple', 'La plus belle salle de congrégation chinoise.', 'Inclus dans le billet vieille ville.', '46 Trần Phú, Minh An, Hội An'),
  P('hoian', 'Plage d’An Bàng', 'Bãi biển An Bàng', 15.9126, 108.3384, 'plage', 'Plage détendue à 4 km, accessible à vélo.', '', 'An Bàng, Cẩm An, Hội An'),
  P('hoian', 'Village de légumes Trà Quế', 'Làng rau Trà Quế', 15.9036, 108.3301, 'nature', 'Village maraîcher, cours de cuisine, balade à vélo.', '', 'Cẩm Hà, Hội An'),

  // ---------- HÔ CHI MINH-VILLE ----------
  P('hcmc', 'Marché Bến Thành', 'Chợ Bến Thành', 10.7725, 106.6980, 'marche', 'Marché emblématique de Saigon. Marché de nuit autour le soir.', 'Négociez les prix (divisez par 2 en douceur).', 'Lê Lợi, Bến Thành, Quận 1, TP. HCM'),
  P('hcmc', 'Cathédrale Notre-Dame de Saigon', 'Nhà thờ Đức Bà Sài Gòn', 10.7798, 106.6990, 'incontournable', 'Briques rouges importées de Toulouse (1880). En restauration.', '', '01 Công xã Paris, Bến Nghé, Quận 1, TP. HCM'),
  P('hcmc', 'Poste centrale', 'Bưu điện Thành phố', 10.7800, 106.7000, 'incontournable', 'Bâtiment colonial avec charpente type Eiffel, juste en face de la cathédrale.', 'Gratuit, envoyez une carte postale !', '02 Công xã Paris, Bến Nghé, Quận 1, TP. HCM'),
  P('hcmc', 'Palais de la Réunification', 'Dinh Độc Lập', 10.7770, 106.6953, 'musee', 'Palais présidentiel du Sud-Vietnam, figé en 1975.', 'Entrée ~65 000 VND.', '135 Nam Kỳ Khởi Nghĩa, Quận 1, TP. HCM'),
  P('hcmc', 'Musée des vestiges de la guerre', 'Bảo tàng Chứng tích Chiến tranh', 10.7795, 106.6921, 'musee', 'Musée très fort sur la guerre du Vietnam.', 'Émotionnellement difficile ; comptez 2 h.', '28 Võ Văn Tần, Quận 3, TP. HCM'),
  P('hcmc', 'Pagode de l’Empereur de Jade', 'Chùa Ngọc Hoàng (Phước Hải Tự)', 10.7922, 106.6981, 'temple', 'Temple taoïste enfumé d’encens, très atmosphérique.', '', '73 Mai Thị Lựu, Đa Kao, Quận 1, TP. HCM'),
  P('hcmc', 'Rue Bùi Viện (vie nocturne)', 'Phố đi bộ Bùi Viện', 10.7672, 106.6930, 'food', 'Rue piétonne animée le soir, bars et street-food.', 'Surveillez téléphone et sac.', 'Bùi Viện, Phạm Ngũ Lão, Quận 1, TP. HCM'),
  P('hcmc', 'Bitexco – Saigon Skydeck', 'Tháp Bitexco', 10.7716, 106.7044, 'vue', 'Vue à 360° depuis le 49e étage.', 'Alternative : prendre un verre au bar du 52e.', '2 Hải Triều, Bến Nghé, Quận 1, TP. HCM'),
  P('hcmc', 'Tunnels de Củ Chi (Bến Đình)', 'Địa đạo Củ Chi – Bến Đình', 11.0600, 106.5280, 'musee', 'Réseau de tunnels du Viêt-Cong, ~1h30 de route.', 'En excursion ou en bateau rapide depuis le quai Bạch Đằng.', 'Nhuận Đức, Củ Chi, TP. HCM'),
  P('hcmc', 'Gare de Saigon', 'Ga Sài Gòn', 10.7823, 106.6772, 'transport', 'Terminus de la ligne Nord-Sud (Réunification Express).', '', '1 Nguyễn Thông, Quận 3, TP. HCM'),
  P('hcmc', 'Aéroport Tân Sơn Nhất', 'Sân bay Quốc tế Tân Sơn Nhất', 10.8188, 106.6519, 'transport', 'À ~30-45 min du centre. Bus 109 (jaune) vers Bến Thành.', 'Grab ~150-200 000 VND vers le Quận 1. Évitez les taxis non officiels.', 'Trường Sơn, Tân Bình, TP. HCM'),

  // ---------- MÉKONG ----------
  P('mekong', 'Marché flottant de Cái Răng', 'Chợ nổi Cái Răng', 10.0060, 105.7470, 'incontournable', 'Le plus grand marché flottant du delta, à voir à l’aube (5h30-7h).', 'Bateau depuis le quai Ninh Kiều, négociez la veille.', 'Cái Răng, Cần Thơ'),
  P('mekong', 'Quai Ninh Kiều', 'Bến Ninh Kiều', 10.0340, 105.7880, 'quartier', 'Promenade au bord du fleuve, marché de nuit, départ des bateaux.', '', 'Hai Bà Trưng, Ninh Kiều, Cần Thơ'),

  // ---------- PHÚ QUỐC ----------
  P('phuquoc', 'Plage de Sao', 'Bãi Sao', 10.0560, 104.0360, 'plage', 'Sable blanc et eau turquoise, sud-est de l’île.', '', 'Bãi Sao, An Thới, Phú Quốc'),
  P('phuquoc', 'Marché de nuit de Dương Đông', 'Chợ đêm Phú Quốc', 10.2180, 103.9600, 'food', 'Fruits de mer, glaces roulées, perles.', '', 'Bạch Đằng, Dương Đông, Phú Quốc'),
  P('phuquoc', 'Téléphérique Hòn Thơm', 'Cáp treo Hòn Thơm', 9.9930, 104.0170, 'vue', 'Un des plus longs téléphériques au-dessus de la mer.', '', 'An Thới, Phú Quốc'),
];

// Phrases utiles (fr, vi, prononciation approximative)
export const PHRASES = [
  ['Bonjour', 'Xin chào', 'sinn tchao'],
  ['Merci', 'Cảm ơn', 'kam eun'],
  ['Excusez-moi', 'Xin lỗi', 'sinn loï'],
  ['Où est… ?', '… ở đâu?', '… eu dô ?'],
  ['C’est combien ?', 'Bao nhiêu tiền?', 'bao gnieou tiènn ?'],
  ['Trop cher !', 'Đắt quá!', 'dat kwa !'],
  ['Pas épicé s’il vous plaît', 'Không cay, làm ơn', 'khom kaï, lam eun'],
  ['Toilettes ?', 'Nhà vệ sinh ở đâu?', 'nya vé sinn eu dô ?'],
  ['L’addition s’il vous plaît', 'Tính tiền, làm ơn', 'tinn tiènn, lam eun'],
  ['Je suis allergique à…', 'Tôi bị dị ứng với…', 'toï bi zi eung veuï…'],
  ['Arrêtez-vous ici', 'Dừng ở đây', 'zeung eu daï'],
  ['Au secours !', 'Cứu tôi với!', 'kiou toï veuï !'],
];

// Phrases pour demander son chemin (générées avec le nom vietnamien du lieu)
export const askPhrases = (vi, viAddr) => [
  { fr: 'Pour demander son chemin à pied', vi: `Xin chào! Làm ơn chỉ giúp tôi đường đi bộ đến ${vi}. Cảm ơn!` },
  { fr: 'Pour un taxi / Grab / xe ôm', vi: `Làm ơn chở tôi đến ${vi}${viAddr ? ` – ${viAddr}` : ''}.` },
  { fr: 'C’est loin d’ici ?', vi: `${vi} có xa đây không?` },
  { fr: 'Combien pour y aller ?', vi: `Đi đến ${vi} bao nhiêu tiền?` },
];
