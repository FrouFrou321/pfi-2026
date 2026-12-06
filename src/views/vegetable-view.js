import { CDN_CONFIG } from '#configs';

const VegetableView = {

    single: (vegetable) => {

        return {
            id: vegetable.id,
            category: vegetable.category,
            nom: vegetable.nom,
            prix: vegetable.prix,
            stock: vegetable.stock,
            origine: vegetable.origine,
            image: vegetable.image,
            imageUrl: vegetable.image
                ? new URL(encodeURIComponent(vegetable.image), `${CDN_CONFIG.baseUrl}/`).href
                : null
        };

    },

    collection: (vegetables) => {

        return vegetables.map(VegetableView.single);

    }

};

export default VegetableView;