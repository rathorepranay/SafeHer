import pandas as pd
import json
import requests
import os
import re

output_geojson = 'crime_risk_map.geojson'

def main():
    print("Downloading India GeoJSON...")
    url = 'https://raw.githubusercontent.com/geohacker/india/master/district/india_district.geojson'
    try:
        resp = requests.get(url)
        india_geojson = resp.json()
    except Exception as e:
        print("Failed GeoJSON fetch:", e)
        return

    # Helper functions
    def clean_district(name):
        if pd.isna(name): return ''
        name = str(name).strip().title()
        name = re.sub(r' City$| Dist$| District$', '', name, flags=re.IGNORECASE).strip()
        return name

    # 1. BASELINE: Simulated Data (To make sure India is populated)
    print("Loading Baseline Simulated Data...")
    df_sim_women = pd.read_csv('../india_crimes_against_women.csv')
    df_sim_acc = pd.read_csv('../india_road_accidents.csv')
    
    df_sim_women['Clean_Dist'] = df_sim_women['Districts/City'].apply(clean_district)
    df_sim_acc['Clean_Dist'] = df_sim_acc['Districts/City'].apply(clean_district)
    
    sim_agg_w = df_sim_women.groupby('Clean_Dist').sum(numeric_only=True).reset_index()
    sim_agg_a = df_sim_acc.groupby('Clean_Dist').sum(numeric_only=True).reset_index()
    sim_agg_w['Crime_Risk'] = sim_agg_w[['Assault on Women - I', 'Sexual Harrassment Total - I', 'Rape (Sec 376) - I']].sum(axis=1)
    sim_agg_a['Accident_Risk'] = sim_agg_a['Road Accidents - Incidence']
    
    df_merged = pd.merge(sim_agg_w[['Clean_Dist', 'Crime_Risk']], sim_agg_a[['Clean_Dist', 'Accident_Risk']], on='Clean_Dist', how='outer').fillna(0)
    df_merged = df_merged.set_index('Clean_Dist')

    # 2. REAL DATA OVERRIDE: Tamil Nadu
    print("Applying Real Data: Tamil Nadu...")
    tn_women = pd.read_csv('../datasets/tn_2023_crimes_against_women.csv')
    tn_acc = pd.read_csv('../datasets/Death by road accident.csv')
    tn_women['Clean_Dist'] = tn_women['Districts/City'].apply(clean_district)
    tn_acc['Clean_Dist'] = tn_acc['Districts/City'].apply(clean_district)
    
    exclude_list = ['Total', 'Total District(S)', 'Cyber Cell', 'Other Units', 'Railway Chennai', 'Railway Trichy', '']
    tn_women = tn_women[~tn_women['Clean_Dist'].str.upper().isin([x.upper() for x in exclude_list])]
    tn_acc = tn_acc[~tn_acc['Clean_Dist'].str.upper().isin([x.upper() for x in exclude_list])]
    
    num_cols_w = [c for c in tn_women.select_dtypes(include='number').columns if c != 'Sl No']
    tn_agg_w = tn_women.groupby('Clean_Dist')[num_cols_w].sum().sum(axis=1) # total crime sum
    num_cols_a = [c for c in tn_acc.select_dtypes(include='number').columns if c not in ['_id', 'Sl No']]
    tn_agg_a = tn_acc.groupby('Clean_Dist')[num_cols_a].sum().sum(axis=1)

    for dist, val in tn_agg_w.items(): df_merged.loc[dist, 'Crime_Risk'] = val
    for dist, val in tn_agg_a.items(): df_merged.loc[dist, 'Accident_Risk'] = val

    # 3. REAL DATA OVERRIDE: Karnataka
    print("Applying Real Data: Karnataka...")
    ka_crimes = pd.read_csv('../datasets/district_wise_crimes_in_karnataka.csv')
    ka_crimes['Clean_Dist'] = ka_crimes['Districts/Units'].apply(clean_district)
    ka_crimes = ka_crimes[~ka_crimes['Clean_Dist'].str.upper().isin([x.upper() for x in exclude_list])]
    
    for c in ['IPC/BNS Crimes', 'SLL Crimes']:
         ka_crimes[c] = pd.to_numeric(ka_crimes[c], errors='coerce').fillna(0)
         
    ka_agg = ka_crimes.groupby('Clean_Dist')[['IPC/BNS Crimes', 'SLL Crimes']].sum().sum(axis=1)
    for dist, val in ka_agg.items(): 
        df_merged.loc[dist, 'Crime_Risk'] = val
        df_merged.loc[dist, 'Accident_Risk'] = 0 # No accident dataset for KA

    # 4. REAL DATA OVERRIDE: Mumbai
    print("Applying Real Data: Mumbai...")
    mh_crimes = pd.read_csv('../datasets/Mumbai_crime.csv')
    mh_crimes['2023 Registered'] = mh_crimes['2023 Registered'].astype(str).str.replace(',', '', regex=False)
    mh_crimes['2023 Registered'] = pd.to_numeric(mh_crimes['2023 Registered'], errors='coerce').fillna(0)
    mumbai_total = mh_crimes['2023 Registered'].sum()
    
    df_merged.loc['Mumbai'] = {'Crime_Risk': mumbai_total, 'Accident_Risk': 0}
    df_merged.loc['Mumbai Suburban'] = {'Crime_Risk': mumbai_total, 'Accident_Risk': 0}

    # Normalize & Score
    print("Calculating final risk scores...")
    df_merged = df_merged.reset_index()
    max_crime = df_merged['Crime_Risk'].max() or 1
    max_acc = df_merged['Accident_Risk'].max() or 1
    df_merged['Risk_Score'] = (df_merged['Crime_Risk'] / max_crime) * 0.7 + (df_merged['Accident_Risk'] / max_acc) * 0.3

    h_thresh = df_merged['Risk_Score'].quantile(0.80)
    m_thresh = df_merged['Risk_Score'].quantile(0.40)

    def categorize(score):
        if score >= h_thresh: return 'High', 'red'
        elif score >= m_thresh: return 'Medium', 'orange'
        else: return 'Low', 'green'

    df_merged[['Risk_Level', 'Risk_Color']] = df_merged['Risk_Score'].apply(categorize).apply(pd.Series)
    risk_dict = df_merged.set_index('Clean_Dist').to_dict('index')

    print("Mapping all Indian districts...")
    output_features = []
    for feature in india_geojson['features']:
        props = feature['properties']
        dist_name = props.get('NAME_2', props.get('dt_name', props.get('district', '')))
        clean_d = clean_district(dist_name)
        
        match = clean_d
        for k in risk_dict.keys():
            if k.lower() in clean_d.lower() or clean_d.lower() in k.lower():
                match = k
                break
                
        metrics = risk_dict.get(match, {'Crime_Risk': 0, 'Accident_Risk': 0, 'Risk_Score': 0, 'Risk_Level': 'Unknown', 'Risk_Color': '#cccccc'})
        
        feature['properties']['Risk_Score'] = metrics.get('Risk_Score', 0)
        feature['properties']['Risk_Level'] = metrics.get('Risk_Level', 'Unknown')
        feature['properties']['Risk_Color'] = metrics.get('Risk_Color', '#cccccc')
        feature['properties']['Crime_Risk'] = metrics.get('Crime_Risk', 0)
        feature['properties']['Accident_Risk'] = metrics.get('Accident_Risk', 0)
        feature['properties']['District'] = match if match else clean_d
        output_features.append(feature)

    final_geojson = {
        "type": "FeatureCollection",
        "features": output_features
    }

    with open(output_geojson, 'w') as f:
        json.dump(final_geojson, f)

    print(f"Saved {output_geojson} successfully with {len(output_features)} features.")


def generate_area_risk():
    """Generate area-level crime risk GeoJSON from area_crime_data.csv"""
    area_csv = '../datasets/area_crime_data.csv'
    area_geojson_out = 'area_crime_risk.geojson'

    if not os.path.exists(area_csv):
        print(f"Area crime CSV not found at {area_csv}. Skipping area risk generation.")
        return

    print("Generating area-level crime risk map...")
    df = pd.read_csv(area_csv)

    # Compute composite risk (same 70/30 formula as districts)
    max_crime = (df['Assault'] + df['Harassment'] + df['Rape']).max() or 1
    max_acc = df['Road_Accidents'].max() or 1

    df['Crime_Total'] = df['Assault'] + df['Harassment'] + df['Rape']
    df['Risk_Score'] = (df['Crime_Total'] / max_crime) * 0.7 + (df['Road_Accidents'] / max_acc) * 0.3

    h_thresh = df['Risk_Score'].quantile(0.80)
    m_thresh = df['Risk_Score'].quantile(0.40)

    def categorize(score):
        if score >= h_thresh:
            return 'High', '#ef4444'
        elif score >= m_thresh:
            return 'Medium', '#f97316'
        else:
            return 'Low', '#22c55e'

    df[['Risk_Level', 'Risk_Color']] = df['Risk_Score'].apply(categorize).apply(pd.Series)

    # Build Point-based GeoJSON
    features = []
    for _, row in df.iterrows():
        feature = {
            "type": "Feature",
            "geometry": {
                "type": "Point",
                "coordinates": [float(row['Lon']), float(row['Lat'])]
            },
            "properties": {
                "Area": row['Area'],
                "District": row['District'],
                "State": row['State'],
                "Assault": int(row['Assault']),
                "Harassment": int(row['Harassment']),
                "Rape": int(row['Rape']),
                "Road_Accidents": int(row['Road_Accidents']),
                "Crime_Total": int(row['Crime_Total']),
                "Risk_Score": round(float(row['Risk_Score']), 4),
                "Risk_Level": row['Risk_Level'],
                "Risk_Color": row['Risk_Color']
            }
        }
        features.append(feature)

    area_geojson = {
        "type": "FeatureCollection",
        "features": features
    }

    with open(area_geojson_out, 'w') as f:
        json.dump(area_geojson, f)

    print(f"Saved {area_geojson_out} with {len(features)} area-level features.")


if __name__ == '__main__':
    main()
    generate_area_risk()
