(function () {
    'use strict';

    let recordsPromise;

    async function loadRecords() {
        let catalogue = window.USTLEAF_PLANTS_DATA;
        if (!catalogue) {
            const response = await fetch('plants.json', { credentials: 'omit' });
            if (!response.ok) throw new Error('植物资料暂时无法加载，请稍后重试。');
            catalogue = await response.json();
        }
        const seen = new Set();
        const records = [];
        for (const plant of catalogue.plants || []) {
            for (const photo of plant.images || []) {
                const imagePath = `plant-database/${plant.image_folder}/${photo.filename}?v=2`;
                if (seen.has(imagePath)) continue;
                seen.add(imagePath);
                records.push({
                    id: `${plant.id}-${photo.filename}`,
                    image_url: imagePath,
                    contributor_name: plant.cn_name || '校园植物',
                    location_text: plant.source_info || 'UST Leaf 植物资料库',
                    plant_guess: plant.latin_name || '',
                    note: plant.description || '',
                    created_at: '',
                    source: 'bundled-plant-catalogue'
                });
            }
        }
        return records;
    }

    window.USTLeafStaticAlbum = Object.freeze({
        load() {
            if (!recordsPromise) recordsPromise = loadRecords().catch((error) => {
                recordsPromise = undefined;
                throw error;
            });
            return recordsPromise;
        }
    });
})();
