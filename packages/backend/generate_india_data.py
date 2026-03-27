import json
import pandas as pd
import requests
import random

# Download India GeoJSON
print("Downloading India GeoJSON...")
url = 'https://raw.githubusercontent.com/geohacker/india/master/district/india_district.geojson'
resp = requests.get(url)
india_geojson = resp.json()

# Extract all unique districts and states
districts_data = []
for feature in india_geojson['features']:
    props = feature['properties']
    state = props.get('NAME_1', props.get('st_nm', 'Unknown State'))
    district = props.get('NAME_2', props.get('dt_name', props.get('district', 'Unknown District')))
    
    districts_data.append({
        'State': state,
        'Districts/City': district
    })

# Convert to DataFrame and drop duplicates
df = pd.DataFrame(districts_data).drop_duplicates()

# Generate realistic mock constraints
# High population states have higher baselines
high_pop = ['Uttar Pradesh', 'Maharashtra', 'Bihar', 'West Bengal', 'Madhya Pradesh', 'Tamil Nadu', 'Rajasthan']
low_pop = ['Sikkim', 'Mizoram', 'Arunachal Pradesh', 'Goa', 'Nagaland', 'Manipur', 'Meghalaya']

crimes_women = []
accidents = []

for idx, row in df.iterrows():
    state = row['State']
    dist = row['Districts/City']
    
    # Base multiplier
    mult = 1.0
    if state in high_pop: mult = random.uniform(2.0, 5.0)
    elif state in low_pop: mult = random.uniform(0.1, 0.5)
    else: mult = random.uniform(0.5, 2.0)
    
    # Crime stats
    assault = int(random.uniform(10, 100) * mult)
    harassment = int(random.uniform(5, 50) * mult)
    rape = int(random.uniform(2, 20) * mult)
    
    crimes_women.append({
        'Sl No': idx + 1,
        'State': state,
        'Districts/City': dist,
        'Assault on Women - I': assault,
        'Sexual Harrassment Total - I': harassment,
        'Rape (Sec 376) - I': rape
    })
    
    # Road accidents
    road_acc = int(random.uniform(50, 500) * mult)
    accidents.append({
        'Sl No': idx + 1,
        'State': state,
        'Districts/City': dist,
        'Road Accidents - Incidence': road_acc
    })

df_women = pd.DataFrame(crimes_women)
df_acc = pd.DataFrame(accidents)

df_women.to_csv('../india_crimes_against_women.csv', index=False)
df_acc.to_csv('../india_road_accidents.csv', index=False)

print(f"Generated data for {len(df_women)} districts across India.")
print("Saved to india_crimes_against_women.csv and india_road_accidents.csv")
