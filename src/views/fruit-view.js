import { CDN_CONFIG } from '#configs';

const FruitView = {

    single: (fruit) => {

        return {
            id: fruit.id,
            category: fruit.category,
            nom: fruit.nom,
            prix: fruit.prix,
            stock: fruit.stock,
            origine: fruit.origine,
            image: fruit.image,
            imageUrl: fruit.image
                ? new URL(encodeURIComponent(fruit.image), `${CDN_CONFIG.baseUrl}/`).href
                : null
        };

    },

    collection: (fruits) => {

        return fruits.map(FruitView.single);

    }

};

export default FruitView;