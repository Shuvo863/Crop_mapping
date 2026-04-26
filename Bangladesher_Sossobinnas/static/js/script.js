document.addEventListener('DOMContentLoaded', () => {
    // Initialize Map
    const map = L.map('map', {
        zoomControl: false,
        dragging: false,
        touchZoom: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        attributionControl: false,
        zoomSnap: 0.1 // Enable fractional zoom for better fit
    }).setView([23.85, 90.3], 7.8);

    // No base map layer (world map) as per requirement

    let divisionsData = null;
    let districtsData = null;
    let cropDatabase = null;
    let divisionLayer = null;
    let districtLayer = null;
    let areaChart = null;
    let productionChart = null;

    let currentMetric = null; // Initially null
    let selectedCrop = "";
    let colorLegend = null;
    let labelVisibility = 'both'; // 'both', 'name', or 'none'

    const DIV_COLORS = ['#3498db', '#e74c3c', '#2ecc71', '#f1c40f', '#9b59b6', '#1abc9c', '#e67e22', '#34495e'];

    const divisionSelect = document.getElementById('division-select');
    const districtSelect = document.getElementById('district-select');
    const selectedLabel = document.getElementById('selected-label');
    const areaModeBtn = document.getElementById('mode-area');
    const prodModeBtn = document.getElementById('mode-production');
    const cropSelect = document.getElementById('crop-select');
    const allDistrictsToggle = document.getElementById('all-districts-toggle');
    const cropSearch = document.getElementById('crop-search');

    // Bengali Translations for UI and Charts
    const UI_TRANSLATIONS = {
        'area': 'আয়তন (একর)',
        'production': 'উৎপাদন (মেট্রিক টন)',
        'top10_area': 'শীর্ষ ১০ ফসল (আয়তন)',
        'top10_production': 'শীর্ষ ১০ ফসল (উৎপাদন)'
    };

    const CROP_MAP = {
        "Jab": "যব", "Cheena & Kaon": "চীনা ও কাওন", "Arhar": "অড়হর", "Gari Kalai": "গারি কলাই",
        "Methi (Fenugreek Plant)": "মেথি", "Joyeen": "যৈন", "Tea": "চা",
        "Tobacco (Jati)": "তামাক", "Tobacco (Virginia)": "তামাক (ভার্জিনিয়া)",
        "Straw berry": "স্ট্রবেরি", "Beat": "বিট", "Marry Gold Flower": "গাঁদা ফুল",
        "Tube Rose Flower": "রজনীগন্ধা ফুল", "Cosmos Flower": "কসমস ফুল",
        "Chrysanthemum Flower": "চন্দ্রমল্লিকা ফুল", "Dalia Flower": "ডালিয়া ফুল",
        "Linseed": "তিসি", "Soyabean": "সয়াবিন", "Aus (Local)": "আউশ (স্থানীয়)",
        "Aus (HYV)": "আউশ (উফশী)", "Aus (Hybrid)": "আউশ (হাইব্রিড)",
        "Broadcast Aman (BONA)": "বোনা আমন", "High Yielding Variety (HYV) Aman (UFSHI)": "উফশী আমন",
        "Hybrid Aman": "হাইব্রিড আমন", "Local Boro": "স্থানীয় বোরো", "HYV Boro": "উফশী বোরো",
        "Hybrid Boro": "হাইব্রিড বোরো", "Groundnut (Kharif)": "চিনাবাদাম (খরিফ)",
        "Kharif Chili": "খরিফ মরিচ", "Ginger": "আদা", "Capsicum": "ক্যাপসিকাম", "Mint": "পুদিনা",
        "Patal": "পটল", "Gladiolas Flower": "গ্ল্যাডিওলাস ফুল", "Mura Kachu": "মুড়া কচু",
        "Oal Kachu": "ওল কচু", "Kharif Maize": "খরিফ ভুট্টা", "Rabi Jower": "রবি জোয়ার",
        "Bh.Jower & Bazra": "ভাদুই জোয়ার ও বাজরা", "Binnidana": "বিন্নিদানা",
        "Wheat": "গম", "Wheat.1": "গম", "Potato (Local)": "আলু (স্থানীয়)", "Potato (HYV)": "আলু (উফশী)",
        "Rose Flower": "গোলাপ ফুল", "Belly Flower": "বেলী ফুল", "Sajna": "সজিনা",
        "Blake cumin": "কালোজিরা", "Tobacco (Matihari)": "তামাক (মতিহারি)", "Orange": "কমলা",
        "Lotkon": "লটকন", "Transplant Aman (ROPA) (L.T)": "রোপা আমন",
        "Rabi Maize": "রবি ভুট্টা", "Maize (Rabi & Kharif)": "ভুট্টা", "Pulses": "ডাল",
        "Gram": "ছোলা", "Lentil (Masur)": "মসুর", "Pea (Motor)": "মটর", "Green gram (Mug)": "মুগ",
        "Black gram (Mashkalai)": "মাসকলাই", "Kheshari": "খেসারি", "Fallon": "ফেলন",
        "Oil seeds": "তৈলবীজ", "Sesame Till (Rabi & Kharif)": "তিল",
        "Rape and Mustard (Local+HYV)": "সরিষা", "Groundnut (Winter)": "চিনাবাদাম (শীতকালীন)",
        "Groundnut (Rabi & kharif)": "চিনাবাদাম (রবি ও খরিফ)", "Coconut": "নারকেল",
        "Sunflower (Surjamukhi)": "সূর্যমুখী", "Spices and Condiments": "মসলা", "Robi Chili": "রবি মরিচ",
        "Onion": "পেঁয়াজ", "Garlic": "রসুন", "Turmeric (Holud)": "হলুদ", "Coriander seed": "ধনিয়া বীজ",
        "Coriander leaf": "ধনেপাতা", "Cassia-leaf": "তেজপাতা", "Sugar Crops": "চিনি জাতীয় ফসল",
        "Sugarcane": "আখ", "Date-palm (Juice)": "খেজুর (রস)", "Date-plam (fruit)": "খেজুর (ফল)",
        "Ripe Palmyra (Tal)": "পাকা তাল", "Green Palmyra (Taler sas)": "তালের শাঁস",
        "Palmyra Palm (Juice)": "তালের রস", "Jute": "পাট", "Minor Fibres": "ক্ষুদ্র তন্তু",
        "Betelnut": "সুপারি", "Betel Leaves": "পান", "Fruits crops": "ফল জাতীয় ফসল",
        "Ripe Banana": "পাকা কলা", "Mango": "আম", "Pineapple": "আনারস", "Jack Fruit": "কাঁঠাল",
        "Ripe Papaya": "পাকা পেঁপে", "Water Melon": "তরমুজ", "Litchi": "লিচু", "Guava": "পেয়ারা",
        "Jujude (Boroi/Kul)": "কুল", "lime and Lemon": "লেবু", "Pomelo (Jambura/ Batavilabu)": "জাম্বুরা",
        "Melon (Banggi)": "বাঙ্গি", "Tamarind (Tetul)": "তেঁতুল", "Star Apple (Jamrul)": "জামরুল",
        "Black Berry": "কালোজাম", "Ata": "আতা", "Dewya": "ডেউয়া", "Carambola apple (Kamranga)": "কামরাঙ্গা",
        "Wood Apple": "বেল", "Green Coconut": "ডাব", "Hog plum (Amra)": "আমড়া", "Myrobalan (Amloki)": "আমলকী",
        "Chalta": "চালতা", "Dragon": "ড্রাগন", "Dalim Fruit": "ডালিম", "Kharamcha": "করমচা",
        "Safeda": "সফেদা", "Sharifa": "শরিফা", "Malta": "মাল্টা", "Water Fruit": "পানিনিফল",
        "Kharif Pumpkin": "খরিফ মিষ্টি কুমড়া", "Kharif Brinjal": "খরিফ বেগুন", "Ridge Gourd (Jhinga)": "ঝিঙা",
        "Bitter Gourd (Karalla)": "করলা", "Khirai": "ক্ষীরা", "Ash Gourd (Chalkumra)": "চালকুমড়া",
        "Cucumber": "শসা", "Indian Spinach (Puishak)": "পুঁইশাক", "Snake Gourd (Chichinga)": "চিচিঙ্গা",
        "Amaranth (Danta)": "ডাঁটা", "Kakrol": "কাকরোল", "Green Papaya (Kacha Pepe)": "কাঁচা পেঁপে",
        "Rabi Brinjal": "রবি বেগুন", "Cauliflower": "ফুলকপি", "Cabbage": "বাঁধাকপি",
        "Rabi Pumpkin": "রবি মিষ্টি কুমড়া", "Tomato": "টমেটো", "Radish": "মুলা", "Beans": "শিম",
        "Bengal Spinach (Palong Shak)": "পালং শাক", "Red Amaranth (Lal Shak)": "লাল শাক", "Carrot": "গাজর",
        "Laushak": "লাউশাক", "Utchee": "উচ্ছে", "Shalgom": "শালগম", "Maan Kachu": "মান কচু",
        "Colocacia (Kachur Lati)": "কচুর লতি", "Kachu Shak": "কচু শাক", "Pat Shak": "পাট শাক",
        "Long bean (Barbati)": "বরবটি", "Sponge Gourd (Dhundul)": "ধুনদুল", "Green Banana": "কাঁচা কলা",
        "Amaranth Shak (Danta Shak)": "ডাঁটা শাক", "Kolmi Shak": "কলমি শাক", "Mukhi Kachu": "মুখী কচু",
        "Pani Kachu": "পানি কচু", "Potato": "আলু", "Sweet Potato": "মিষ্টি আলু", "Mulberry": "তুঁত"
    };

    function translateCrop(en) {
        return CROP_MAP[en] || en;
    }

    const AREA_SCALE = [
        [255, 255, 224], // Light Yellow (Low)
        [255, 255, 0],   // Yellow
        [144, 238, 144], // Light Green
        [0, 100, 0],     // Green
        [3, 57, 108],    // Blue
        [1, 31, 75]      // Dark Blue (High)
    ];

    const PROD_SCALE = [
        [255, 255, 224], // Light Yellow (Low)
        [255, 255, 0],   // Yellow
        [255, 204, 153], // Light Orange
        [255, 165, 0],   // Orange
        [255, 153, 153], // Light Red
        [255, 0, 0],     // Red
        [139, 0, 0]      // Dark Red (High)
    ];

    function getColor(value, min, max, mode) {
        if (value === 0) return '#ffffff';

        const logValue = Math.log1p(value);
        const logMin = Math.log1p(min);
        const logMax = Math.log1p(max);
        const ratio = (logMax === logMin) ? 1 : (logValue - logMin) / (logMax - logMin);

        const scale = mode === 'area' ? AREA_SCALE : PROD_SCALE;
        const n = scale.length;

        // Find the segment
        let scaledRatio = ratio * (n - 1);
        let index = Math.floor(scaledRatio);
        if (index >= n - 1) index = n - 2;
        let subRatio = scaledRatio - index;

        const low = scale[index];
        const high = scale[index + 1];

        const r = Math.round(low[0] + subRatio * (high[0] - low[0]));
        const g = Math.round(low[1] + subRatio * (high[1] - low[1]));
        const b = Math.round(low[2] + subRatio * (high[2] - low[2]));

        return `rgb(${r},${g},${b})`;
    }

    // Load Data
    Promise.all([
        fetch('/static/data/divisions.geojson').then(res => res.json()),
        fetch('/static/data/districts.geojson').then(res => res.json()),
        fetch('/api/crop-data').then(res => res.json())
    ]).then(([divisions, districts, crops]) => {
        divisionsData = divisions;
        districtsData = districts;
        cropDatabase = crops;

        populateDivisions();
        populateCropsSorted();
        showDivisions();
        updateCharts(); // Initial charts for all Bangladesh
    }).catch(err => console.error('Error loading data:', err));

    function populateCropsSorted(searchQuery = '') {
        const cropTotalsBN = {}; // Totals by Bengali Name

        Object.values(cropDatabase.districts).forEach(d => {
            Object.entries(d.stats).forEach(([cropEn, stat]) => {
                const bnName = translateCrop(cropEn);
                // If search query exists, only include if it matches
                if (searchQuery && !bnName.includes(searchQuery)) return;

                cropTotalsBN[bnName] = (cropTotalsBN[bnName] || 0) + (stat[currentMetric] || 0);
            });
        });

        // Convert and sort by totals
        const sorted = Object.keys(cropTotalsBN).sort((a, b) => cropTotalsBN[b] - cropTotalsBN[a]);

        const currentSelection = cropSelect.value;
        cropSelect.innerHTML = '<option value="">-- ফসল --</option>';
        sorted.forEach(bnName => {
            const opt = document.createElement('option');
            opt.value = bnName;
            opt.textContent = bnName;
            cropSelect.appendChild(opt);
        });
        if (currentSelection && sorted.includes(currentSelection)) {
            cropSelect.value = currentSelection;
        }
    }

    cropSearch.addEventListener('input', (e) => {
        populateCropsSorted(e.target.value.trim());
    });

    cropSelect.onchange = (e) => {
        selectedCrop = e.target.value || null;
        refreshView();
    };

    function refreshView() {
        if (allDistrictsToggle.checked) {
            showAllDistricts();
            updateCharts('all_districts');
        } else if (districtSelect.value) {
            highlightDistrict(districtSelect.value);
            updateCharts('district', districtSelect.value);
        } else if (divisionSelect.value) {
            showDistricts(divisionSelect.value);
            updateCharts('division', divisionSelect.value);
        } else {
            showDivisions();
            updateCharts('all');
        }
    }

    function updateCharts(filterType = 'all', filterValue = '') {
        let areaData = {};
        let prodData = {};

        Object.keys(cropDatabase.districts).forEach(dist => {
            const distInfo = cropDatabase.districts[dist];
            const include = (filterType === 'all' || filterType === 'all_districts') ||
                (filterType === 'division' && distInfo.division === filterValue) ||
                (filterType === 'district' && dist === filterValue);

            if (include) {
                Object.keys(distInfo.stats).forEach(cropEn => {
                    const bnName = translateCrop(cropEn);
                    areaData[bnName] = (areaData[bnName] || 0) + distInfo.stats[cropEn].area;
                    prodData[bnName] = (prodData[bnName] || 0) + distInfo.stats[cropEn].production;
                });
            }
        });

        const getTop10 = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, 10);
        renderChart('areaChart', getTop10(areaData), UI_TRANSLATIONS.top10_area, '#27ae60', areaChart, c => areaChart = c);
        renderChart('productionChart', getTop10(prodData), UI_TRANSLATIONS.top10_production, '#d35400', productionChart, c => productionChart = c);
    }

    function renderChart(canvasId, data, label, color, existingChart, setChart) {
        const ctx = document.getElementById(canvasId).getContext('2d');
        if (existingChart) existingChart.destroy();
        const newChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.map(d => d[0]), // Already Bengali names
                datasets: [{ label: label, data: data.map(d => d[1]), backgroundColor: color, borderRadius: 5 }]
            },
            options: {
                indexAxis: 'y', maintainAspectRatio: false,
                scales: {
                    x: { ticks: { font: { family: 'Hind Siliguri', size: 14 } } },
                    y: { ticks: { font: { family: 'Hind Siliguri', size: 16 } } }
                },
                plugins: { legend: { display: false }, title: { display: true, text: label, font: { family: 'Hind Siliguri', size: 22 } } }
            }
        });
        setChart(newChart);
    }

    // Colors for divisions (aesthetic palette) - used when no crop is selected
    const divisionColors = {
        'Barisal': '#a29bfe',
        'Chittagong': '#ffeaa7',
        'Dhaka': '#55efc4',
        'Khulna': '#81ecec',
        'Mymensingh': '#fab1a0',
        'Rajshahi': '#b2bec3',
        'Rangpur': '#fdcb6e',
        'Sylhet': '#74b9ff'
    };

    // List of colors for districts to ensure diversity - used when no crop is selected
    const districtColorPalette = [
        '#74b9ff', '#a29bfe', '#fab1a0', '#ff7675', '#fd79a8',
        '#55efc4', '#81ecec', '#ffeaa7', '#fdcb6e', '#e17055',
        '#00b894', '#00cec9', '#0984e3', '#6c5ce7', '#ffeaa7'
    ];

    function getDistrictColor(districtNameEn) {
        // Find the index of the district within its division to assign a consistent color
        const division = districtsData.features.find(f => f.properties.name_en === districtNameEn)?.properties.division_en;
        const filteredDistrictsInDivision = districtsData.features
            .filter(f => f.properties.division_en === division)
            .sort((a, b) => a.properties.name_en.localeCompare(b.properties.name_en));
        const index = filteredDistrictsInDivision.findIndex(f => f.properties.name_en === districtNameEn);
        return districtColorPalette[index % districtColorPalette.length];
    }

    function populateDivisions() {
        const sortedDivisions = divisionsData.features
            .map(f => ({ en: f.properties.name_en, bn: f.properties.name_bn }))
            .sort((a, b) => a.bn.localeCompare(b.bn, 'bn'));

        sortedDivisions.forEach(div => {
            const option = document.createElement('option');
            option.value = div.en;
            option.textContent = div.bn;
            divisionSelect.appendChild(option);
        });
    }

    // Bengali Number Converter
    const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    function toBN(n) {
        if (n === undefined || n === null || isNaN(n)) return '০';
        const s = Math.round(n).toLocaleString('en-US');
        return s.split('').map(char => {
            if (char >= '0' && char <= '9') return BN_DIGITS[parseInt(char)];
            if (char === ',') return ',';
            return char;
        }).join('');
    }

    function showAllDistricts() {
        try {
            if (divisionLayer) map.removeLayer(divisionLayer);
            if (districtLayer) map.removeLayer(districtLayer);
            map.eachLayer(l => { if (l instanceof L.Marker) map.removeLayer(l); });

            let stats = [];
            districtsData.features.forEach(f => {
                let val = 0;
                if (selectedCrop && cropDatabase.districts[f.properties.name_en]) {
                    Object.keys(cropDatabase.districts[f.properties.name_en].stats).forEach(cropEn => {
                        if (translateCrop(cropEn) === selectedCrop) {
                            val += (cropDatabase.districts[f.properties.name_en].stats[cropEn]?.[currentMetric] || 0);
                        }
                    });
                }
                f.properties.currentVal = val;
                stats.push(val);
            });

            const min = stats.length ? Math.min(...stats) : 0;
            const max = stats.length ? Math.max(...stats) : 1;

            districtLayer = L.geoJSON(districtsData, {
                style: (f) => {
                    const distIndex = districtsData.features.findIndex(feat => feat.properties.name_en === f.properties.name_en);
                    const showChoropleth = selectedCrop && currentMetric;
                    return {
                        fillColor: showChoropleth ? getColor(f.properties.currentVal, min, max, currentMetric) : (districtColorPalette[distIndex % districtColorPalette.length] || '#ddd'),
                        weight: 1, opacity: 1, color: '#000', fillOpacity: 0.8
                    };
                },
                onEachFeature: (feature, layer) => {
                    const visibility = labelVisibility;
                    if (visibility === 'none') return;

                    const showVal = visibility === 'both' && selectedCrop && currentMetric;
                    const labelTxt = feature.properties.name_bn + (showVal ? `<br>${toBN(feature.properties.currentVal)}` : '');
                    const center = layer.getBounds().getCenter();
                    L.marker(center, {
                        icon: L.divIcon({ className: 'district-label', html: `<div>${labelTxt}</div>`, iconSize: [140, 60] }),
                        interactive: false
                    }).addTo(map);
                }
            }).addTo(map);
            map.fitBounds(districtLayer.getBounds(), { padding: [5, 5] });
            if (selectedCrop && currentMetric) addLegend(min, max);
        } catch (e) {
            console.error("Error in showAllDistricts:", e);
        }
    }

    function showDivisions() {
        try {
            if (divisionLayer) map.removeLayer(divisionLayer);
            if (districtLayer) map.removeLayer(districtLayer);
            map.eachLayer(l => { if (l instanceof L.Marker) map.removeLayer(l); });

            let stats = [];
            divisionsData.features.forEach(f => {
                let divTotal = 0;
                if (selectedCrop && cropDatabase.districts) {
                    Object.keys(cropDatabase.districts).forEach(d => {
                        if (cropDatabase.districts[d].division === f.properties.name_en) {
                            // Sum up all English keys that map to this Bengali name
                            Object.keys(cropDatabase.districts[d].stats).forEach(cropEn => {
                                if (translateCrop(cropEn) === selectedCrop) {
                                    divTotal += (cropDatabase.districts[d].stats[cropEn]?.[currentMetric] || 0);
                                }
                            });
                        }
                    });
                }
                f.properties.currentVal = divTotal;
                stats.push(divTotal);
            });

            const min = stats.length ? Math.min(...stats) : 0;
            const max = stats.length ? Math.max(...stats) : 1;

            divisionLayer = L.geoJSON(divisionsData, {
                style: (f) => {
                    const divIndex = divisionsData.features.findIndex(feat => feat.properties.name_en === f.properties.name_en);
                    const showChoropleth = selectedCrop && currentMetric;
                    return {
                        fillColor: showChoropleth ? getColor(f.properties.currentVal, min, max, currentMetric) : (DIV_COLORS[divIndex % DIV_COLORS.length] || '#ddd'),
                        weight: 2, opacity: 1, color: '#000', fillOpacity: 0.8
                    };
                },
                onEachFeature: (feature, layer) => {
                    const visibility = labelVisibility;
                    if (visibility === 'none') return;

                    const showVal = visibility === 'both' && selectedCrop && currentMetric;
                    const labelTxt = feature.properties.name_bn + (showVal ? `<br>${toBN(feature.properties.currentVal)}` : '');
                    const center = layer.getBounds().getCenter();
                    L.marker(center, {
                        icon: L.divIcon({ className: 'division-label', html: `<div>${labelTxt}</div>`, iconSize: [140, 60] }),
                        interactive: false
                    }).addTo(map);
                    layer.on('click', () => {
                        divisionSelect.value = feature.properties.name_en;
                        divisionSelect.dispatchEvent(new Event('change'));
                    });
                }
            }).addTo(map);
            map.fitBounds(divisionLayer.getBounds(), { padding: [5, 5] });
            if (selectedCrop) addLegend(min, max);
        } catch (e) {
            console.error("Error in showDivisions:", e);
        }
    }

    function showDistricts(divisionNameEn) {
        try {
            if (divisionLayer) map.removeLayer(divisionLayer);
            if (districtLayer) map.removeLayer(districtLayer);
            map.eachLayer(l => { if (l instanceof L.Marker) map.removeLayer(l); });

            const filtered = districtsData.features.filter(f => f.properties.division_en === divisionNameEn);
            let stats = [];
            filtered.forEach(f => {
                let val = 0;
                if (selectedCrop && cropDatabase.districts[f.properties.name_en]) {
                    Object.keys(cropDatabase.districts[f.properties.name_en].stats).forEach(cropEn => {
                        if (translateCrop(cropEn) === selectedCrop) {
                            val += (cropDatabase.districts[f.properties.name_en].stats[cropEn]?.[currentMetric] || 0);
                        }
                    });
                }
                f.properties.currentVal = val;
                stats.push(val);
            });

            const min = stats.length ? Math.min(...stats) : 0;
            const max = stats.length ? Math.max(...stats) : 1;

            districtLayer = L.geoJSON(filtered, {
                style: (f) => {
                    const distIndex = filtered.findIndex(feat => feat.properties.name_en === f.properties.name_en);
                    const showChoropleth = selectedCrop && currentMetric;
                    return {
                        fillColor: showChoropleth ? getColor(f.properties.currentVal, min, max, currentMetric) : (districtColorPalette[distIndex % districtColorPalette.length] || '#ddd'),
                        weight: 1.5, opacity: 1, color: '#000', fillOpacity: 0.9
                    };
                },
                onEachFeature: (feature, layer) => {
                    const visibility = labelVisibility;
                    if (visibility === 'none') return;

                    const showVal = visibility === 'both' && selectedCrop && currentMetric;
                    const labelTxt = feature.properties.name_bn + (showVal ? `<br>${toBN(feature.properties.currentVal)}` : '');
                    const center = layer.getBounds().getCenter();
                    L.marker(center, {
                        icon: L.divIcon({ className: 'district-label', html: `<div>${labelTxt}</div>`, iconSize: [140, 60] }),
                        interactive: false
                    }).addTo(map);
                    layer.on('click', () => {
                        districtSelect.value = feature.properties.name_en;
                        districtSelect.dispatchEvent(new Event('change'));
                    });
                }
            }).addTo(map);
            map.fitBounds(districtLayer.getBounds(), { padding: [10, 10] });
            if (selectedCrop) addLegend(min, max);
        } catch (e) {
            console.error("Error in showDistricts:", e);
        }
    }

    function highlightDistrict(districtNameEn) {
        districtLayer.eachLayer(l => {
            if (l.feature.properties.name_en === districtNameEn) {
                l.setStyle({ fillOpacity: 1, weight: 4, color: '#000' });
                map.fitBounds(l.getBounds(), { padding: [150, 150] });
            } else {
                l.setStyle({ fillOpacity: 0.2, weight: 1 });
            }
        });
    }

    function addLegend(min, max) {
        if (colorLegend) map.removeControl(colorLegend);
        if (!selectedCrop) return;

        // Sanitize min/max
        if (isNaN(min)) min = 0;
        if (isNaN(max)) max = 1;
        if (max === min) max = min + 1;

        colorLegend = L.control({ position: 'bottomleft' });
        colorLegend.onAdd = function () {
            const div = L.DomUtil.create('div', 'info legend');
            const scale = currentMetric === 'area' ? AREA_SCALE : PROD_SCALE;
            const gradientCss = scale.map(c => `rgb(${c[0]},${c[1]},${c[2]})`).join(', ');

            div.innerHTML = `<b>${UI_TRANSLATIONS[currentMetric]}</b>`;
            div.innerHTML += `
                <i style="background: linear-gradient(to top, ${gradientCss})"></i>
                <div class="labels">
                    <div><span style="color:#2c3e50">সর্বোচ্চ:</span> ${toBN(max)}</div>
                    <div style="flex:1"></div>
                    <div><span style="color:#2c3e50">সর্বনিম্ন:</span> ${toBN(min)}</div>
                </div>
            `;
            return div;
        };
        colorLegend.addTo(map);
    }

    // Toggle logic for metrics
    areaModeBtn.addEventListener('click', () => {
        if (currentMetric === 'area') {
            currentMetric = null;
            areaModeBtn.classList.remove('active');
        } else {
            currentMetric = 'area';
            areaModeBtn.classList.add('active');
            prodModeBtn.classList.remove('active');
        }
        updateMapAndCharts();
    });

    prodModeBtn.addEventListener('click', () => {
        if (currentMetric === 'production') {
            currentMetric = null;
            prodModeBtn.classList.remove('active');
        } else {
            currentMetric = 'production';
            prodModeBtn.classList.add('active');
            areaModeBtn.classList.remove('active');
        }
        updateMapAndCharts();
    });

    function updateMapAndCharts() {
        populateCropsSorted();
        if (allDistrictsToggle.checked) {
            showAllDistricts();
            updateCharts('all_districts');
        } else if (districtSelect.value) {
            highlightDistrict(districtSelect.value);
            updateCharts('district', districtSelect.value);
        } else if (divisionSelect.value) {
            showDistricts(divisionSelect.value);
            updateCharts('division', divisionSelect.value);
        } else {
            showDivisions();
            updateCharts('all');
        }
    }

    allDistrictsToggle.addEventListener('change', (e) => {
        const active = e.target.checked;
        divisionSelect.disabled = active;
        districtSelect.disabled = active;
        if (active) {
            divisionSelect.value = "";
            districtSelect.value = "";
        }
        refreshView();
    });

    // Label visibility controls
    document.querySelectorAll('input[name="label-visibility"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            labelVisibility = e.target.value;
            refreshView();
        });
    });

    // Division/District Selectors (Sync)
    divisionSelect.onchange = (e) => {
        const val = e.target.value;
        const bnName = e.target.options[e.target.selectedIndex].text;
        selectedLabel.textContent = val ? bnName : 'সব বিভাগ ও জেলা'; // Update selected label
        populateDistrictSelect(val);
        refreshView();
    };
    districtSelect.onchange = (e) => {
        const val = e.target.value;
        const bnName = e.target.options[e.target.selectedIndex].text;
        const divBnName = (divisionSelect.selectedIndex >= 0) ? divisionSelect.options[divisionSelect.selectedIndex].text : '';
        selectedLabel.textContent = val ? bnName : divBnName; // Update selected label
        refreshView();
    };

    function populateDistrictSelect(val) {
        districtSelect.innerHTML = '<option value="">-- জেলা --</option>';
        if (!val) { districtSelect.disabled = true; return; }
        districtSelect.disabled = false;
        districtsData.features.filter(f => f.properties.division_en === val)
            .sort((a, b) => a.properties.name_bn.localeCompare(b.properties.name_bn, 'bn'))
            .forEach(d => {
                const opt = document.createElement('option');
                opt.value = d.properties.name_en; opt.textContent = d.properties.name_bn;
                districtSelect.appendChild(opt);
            });
    }
});

const style = document.createElement('style');
style.textContent = `
    .division-label div, .district-label div {
        font-weight: 800;
        font-size: 18px;
        color: #1a1a1a;
        text-shadow: -2px -2px 0 #fff, 2px -2px 0 #fff, -2px 2px 0 #fff, 2px 2px 0 #fff;
        pointer-events: none;
        white-space: nowrap;
        text-align: center;
        line-height: 1.2;
    }
    .district-label div {
        font-size: 14px;
        font-weight: 700;
    }
    .legend {
        background: white;
        padding: 1.5rem;
        border-radius: 12px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.15);
        font-family: 'Hind Siliguri', sans-serif;
        font-size: 1rem;
        font-weight: 600;
        border: 1px solid #eee;
    }
    .legend b {
        display: block;
        margin-bottom: 10px;
        font-size: 1.1rem;
        color: var(--primary-color);
    }
    .legend i {
        width: 25px;
        height: 25px;
        float: left;
        margin-right: 12px;
        opacity: 0.9;
        border-radius: 4px;
    }
`;
document.head.appendChild(style);
