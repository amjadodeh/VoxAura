#!/bin/bash

# Package VoxAura extension for Chrome Web Store submission
# This script creates a ZIP file excluding development files

set -e

echo "Building extension..."
npm run build

VERSION=$(node -p "require('./package.json').version")
OUTPUT_FILE="voxaura-${VERSION}.zip"

echo "Creating package: ${OUTPUT_FILE}"

# Create temporary directory
TEMP_DIR=$(mktemp -d)
EXT_DIR="${TEMP_DIR}/voxaura"

mkdir -p "${EXT_DIR}"

# Copy required files
echo "Copying files..."

# Core files
cp manifest.json "${EXT_DIR}/"
cp background.html "${EXT_DIR}/"
cp background.js "${EXT_DIR}/"
cp constants.js "${EXT_DIR}/"
cp helpers.js "${EXT_DIR}/"

# Directories
cp -r assets "${EXT_DIR}/"
cp -r communication "${EXT_DIR}/"
cp -r content "${EXT_DIR}/"
cp -r intentEngine "${EXT_DIR}/"
cp -r intents "${EXT_DIR}/"
cp -r lib "${EXT_DIR}/"
cp -r microphone "${EXT_DIR}/"
cp -r onboarding "${EXT_DIR}/"
cp -r public "${EXT_DIR}/"
cp -r vendor "${EXT_DIR}/"

# Remove source files from onboarding (keep only compiled .js)
rm -f "${EXT_DIR}/onboarding/"*.jsx

# Remove development files
find "${EXT_DIR}" -name "*.jsx" -delete
find "${EXT_DIR}" -name ".git" -type d -exec rm -rf {} + 2>/dev/null || true
find "${EXT_DIR}" -name ".DS_Store" -delete
find "${EXT_DIR}" -name "Thumbs.db" -delete

# Create ZIP file
cd "${TEMP_DIR}"
zip -r "${OUTPUT_FILE}" voxaura/ > /dev/null
mv "${OUTPUT_FILE}" "${OLDPWD}/"

# Cleanup
rm -rf "${TEMP_DIR}"

echo "✓ Package created: ${OUTPUT_FILE}"
echo "✓ Ready for Chrome Web Store submission"

