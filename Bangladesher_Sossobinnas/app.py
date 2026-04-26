from flask import Flask, send_from_directory, render_template, jsonify
import os
import pandas as pd
import json

app = Flask(__name__)

# Cache for crop data
_crop_data_cache = None

def load_crop_data():
    global _crop_data_cache
    if _crop_data_cache is not None:
        return _crop_data_cache
    
    path = "/mnt/storage1/Fayshal Project/Crop_Bangladesh/Crop_Database_2023_2024_BN.xlsx"
    # Read with multi-level headers
    df = pd.read_excel(path, header=[0, 1])
    
    # Header Level 0 has Crop Names (and 'জেলার নাম')
    # Header Level 1 has 'আয়তন (একর)' and 'উৎপাদন (মেট্রিক টন)'
    
    crops = []
    # Identify unique crops (starts at index 2, skip every 2nd or use level 0 uniques)
    for c in range(2, len(df.columns), 2):
        crop_bn = str(df.columns[c][0])
        if not crop_bn.startswith('Unnamed:'):
            crops.append(crop_bn)

    # Load GeoJSON to get name mapping
    geojson_path = "/mnt/storage1/Fayshal Project/Crop_Bangladesh/geojson_data/districts.geojson"
    with open(geojson_path, 'r') as f:
        geo_data = json.load(f)
    
    # result structure uses English names for keys for frontend consistency
    result = {
        "crops": crops,
        "districts": {}
    }

    # Map Bengali names from GeoJSON to English names
    bn_to_en = {}
    for f in geo_data['features']:
        en_name = f['properties']['name_en']
        bn_name = f['properties']['name_bn']
        bn_to_en[bn_name] = en_name
        
        # Initialize results
        result["districts"][en_name] = {
            "division": f['properties']['division_en'],
            "name_bn": bn_name,
            "stats": {c: {"area": 0, "production": 0} for c in crops}
        }

    # Manual fixes for name mismatches in Excel (Bengali) vs GeoJSON (Bengali)
    # The Excel file uses these exact Bengali names:
    xlsx_bn_to_geo_en = {
        'চাপাই নবাবগঞ্জ': 'Chapai Nawabganj',
        'মৌলভীবাজার': 'Maulvibazar',
        'ব্রাহ্মণবাড়িয়া': 'Brahamanbaria',
        'খাগড়াছড়ি': 'Khagrachhari',
        'বান্দরবান': 'Bandarban',
        'রাঙ্গামাটি': 'Rangamati',
        'যশোর': 'Jessore'
    }

    for _, row in df.iterrows():
        dist_bn = str(row.iloc[1]).strip()
        if dist_bn == 'nan' or dist_bn == 'Bangladesh' or dist_bn == 'বাংলাদেশ': continue
        
        # Match via mapping or direct lookup
        geo_en_name = xlsx_bn_to_geo_en.get(dist_bn) or bn_to_en.get(dist_bn)
        
        if geo_en_name and geo_en_name in result["districts"]:
            for i, crop_bn in enumerate(crops):
                area_val = row.iloc[2 + i*2]
                prod_val = row.iloc[3 + i*2]
                
                result["districts"][geo_en_name]["stats"][crop_bn] = {
                    "area": float(area_val) if pd.notna(area_val) else 0,
                    "production": float(prod_val) if pd.notna(prod_val) else 0
                }

    _crop_data_cache = result
    return result

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/crop-data')
def get_crop_data():
    return jsonify(load_crop_data())

@app.route('/download-xlsx')
def download_xlsx():
    return send_from_directory('/mnt/storage1/Fayshal Project/Crop_Bangladesh', 'Crop_Database_2023_2024_BN.xlsx', as_attachment=True)

@app.route('/static/<path:path>')
def send_static(path):
    return send_from_directory('static', path)

if __name__ == '__main__':
    app.run(debug=True, port=5320)
