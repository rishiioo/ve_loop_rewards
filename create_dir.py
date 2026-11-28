import os
import sys

base = 'd:/ve_loop_rewards'
dirs = [
    'frontend',
    'frontend/src',
    'frontend/src/components',
    'frontend/src/services',
    'frontend/src/types',
    'frontend/public',
]

for d in dirs:
    path = os.path.join(base, d)
    os.makedirs(path, exist_ok=True)
    print(f'Created: {path}')

print('All directories created')