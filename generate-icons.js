// Скрипт для генерации иконок PWA
// Запустите в Node.js: node generate-icons.js

const { createCanvas } = require('canvas');
const fs = require('fs');

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const backgroundColor = '#0f0f0f';
const textColor = '#ffffff';

sizes.forEach(size => {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');
    
    // Фон
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, size, size);
    
    // Текст (логотип)
    ctx.fillStyle = textColor;
    ctx.font = `bold ${size / 4}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GS', size / 2, size / 2);
    
    // Сохраняем файл
    const buffer = canvas.toBuffer('image/png');
    fs.writeFileSync(`icon-${size}x${size}.png`, buffer);
    
    console.log(`Создана иконка: icon-${size}x${size}.png`);
});

console.log('Все иконки созданы!');