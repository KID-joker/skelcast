/** Business model for the examples, not part of the Skelcast library API. */
export interface Product {
  id: string;
  title: string;
  description: string;
  cover: string;
  price: number;
  enabled: boolean;
  tags: string[];
  author: { name: string };
}
