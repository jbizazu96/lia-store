import type {Product} from "@shared/types/product";
import {FlatList, StyleSheet, View} from "react-native";
import {Heading} from "@/components/Heading";
import {ProductCard} from "@/components/ProductCard";
import {GUTTER} from "@/theme";

interface ProductRailProps {
  title: string;
  products: Product[];
  action?: string;
  onPress?: () => void;
  /* A line below a product's name in place of its size, such as its store. */
  noteFor?: (product: Product) => string;
}

/* A titled row of products to swipe through. */
export function ProductRail({title, products, action, onPress, noteFor}: ProductRailProps) {
  return (
    <View>
      <Heading title={title} action={action} onPress={onPress}/>
      <FlatList
        horizontal
        data={products}
        keyExtractor={(product) => product.id}
        renderItem={({item}) => <ProductCard product={item} width={150} note={noteFor?.(item)}/>}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.products}
      />
    </View>
  );
}

const styles = StyleSheet.create({products: {gap: 12, paddingHorizontal: GUTTER, paddingTop: 4}});
