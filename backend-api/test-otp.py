#!/usr/bin/env python3
import requests
import json
import sys

url = 'http://localhost:5000/api/creator/login'
payload = {'email': 'test@priyasa.com'}
headers = {'Content-Type': 'application/json'}

print('📤 Testing OTP Login Endpoint')
print(f'   URL: {url}')
print(f'   Payload: {json.dumps(payload)}')
print()

try:
    print('Sending request...')
    response = requests.post(url, json=payload, headers=headers, timeout=10)
    
    print(f'\n✅ Response Status: {response.status_code}')
    print(f'Response Body:\n{json.dumps(response.json(), indent=2)}')
    
    # Check if OTP was sent or error occurred
    data = response.json()
    if response.status_code == 200:
        print('\n✅ SUCCESS - OTP appears to have been sent!')
    else:
        print(f'\n❌ ERROR - {data.get("message", "Unknown error")}')
        
except requests.exceptions.ConnectionError as e:
    print(f'❌ Connection Error: Cannot connect to backend at {url}')
    print(f'   Error: {e}')
    sys.exit(1)
except Exception as e:
    print(f'❌ Error: {e}')
    sys.exit(1)
