import json
import sys
from backend.app.main import app
from fastapi.testclient import TestClient

client = TestClient(app)

# 1. Health
r = client.get('/health')
print('HEALTH:', r.status_code, r.json())
assert r.status_code == 200

# 2. Scenarios list
r = client.get('/api/demo/scenarios')
scenarios = r.json()
print('SCENARIOS COUNT:', len(scenarios))
assert len(scenarios) == 10

# 3. Each scenario
for sc in scenarios:
    sid = sc['id']
    resp = client.get(f'/api/demo/scenario/{sid}')
    print(f"SCENARIO {sid}: status={resp.status_code}, executable={sc.get('isExecutable')}")
    if sid == 'TC-05':
        assert resp.status_code == 404
    else:
        assert resp.status_code == 200
        data = resp.json()
        assert 'events' in data
        assert 'edges' in data
        assert 'mitre_mappings' in data

# 4. Explanations
r = client.get('/api/demo/explanation?scenario_id=TC-10')
print('EXPLANATION TC-10:', r.status_code, r.json().get('scenario_id'), r.json().get('provider'))
assert r.status_code == 200

# 5. Live Inference POST /api/detect
with open('models/feature_columns.json') as f:
    cols = json.load(f)

# Valid benign vector
features = {c: 0.0 for c in cols}
features['L4_SRC_PORT'] = 443
features['L4_DST_PORT'] = 51234
features['PROTOCOL'] = 6
features['IN_BYTES'] = 1024
features['OUT_BYTES'] = 2048

r = client.post('/api/detect', json={'features': features})
data = r.json()
print('DETECT VALID:', r.status_code, 'source=', data.get('detection_source'), 'sup_score=', data.get('supervised_score'), 'anom_score=', data.get('anomaly_score'))
assert r.status_code == 200
assert data.get('detection_source') in ['SUPERVISED', 'ANOMALY', 'BOTH', 'NONE']
assert data.get('supervised_prediction') in ['attack', 'benign']
assert data.get('anomaly_prediction') in ['anomaly', 'normal']

# Missing feature
bad_features = {'L4_SRC_PORT': 443}
r = client.post('/api/detect', json={'features': bad_features})
print('DETECT MISSING:', r.status_code, r.json().get('detail'))
assert r.status_code == 422

# Invalid feature value
invalid_features = {c: 0.0 for c in cols}
invalid_features['L4_SRC_PORT'] = 'NOT_A_NUMBER'
r = client.post('/api/detect', json={'features': invalid_features})
print('DETECT INVALID:', r.status_code)
assert r.status_code == 422

print('ALL END-TO-END SMOKE CHECKS PASSED!')
