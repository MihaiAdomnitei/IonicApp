#!/bin/bash

# Script pentru a rula aplicația Ionic pe iOS
# Folosește această comandă în terminal pentru a testa pe simulator sau telefon

echo "🚀 Pornirea aplicației Ionic pentru iOS..."

# Setează DEVELOPER_DIR pentru a evita problema cu Xcode
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer

# Navighează la directorul proiectului
cd "$(dirname "$0")"

echo "📱 Opțiuni de testare:"
echo "1. Testare în simulator iOS"
echo "2. Testare pe telefon fizic"
echo "3. Deschide Xcode pentru configurare manuală"
echo ""

read -p "Alege o opțiune (1-3): " choice

case $choice in
    1)
        echo "🔧 Pornirea simulatorului iOS..."
        ionic capacitor run ios --livereload --external
        ;;
    2)
        echo "📱 Pregătirea pentru testare pe telefon..."
        echo "Asigură-te că telefonul este conectat prin USB și deblocat!"
        ionic capacitor run ios --livereload --external --target="iPhone"
        ;;
    3)
        echo "🛠️ Deschiderea Xcode pentru configurare manuală..."
        ionic capacitor open ios
        ;;
    *)
        echo "❌ Opțiune invalidă!"
        exit 1
        ;;
esac

echo "✅ Procesul s-a finalizat!"


