export type Puppy = {
  id: string
  name: string
  tagline: string
  priceCentsPerDay: number
  image: string
  alt: string
}

export const PUPPIES: Puppy[] = [
  {
    id: 'buddy-golden',
    name: 'Buddy',
    tagline: 'Golden retriever · gentle, loves fetch and belly rubs.',
    priceCentsPerDay: 7500,
    image:
      'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=600&q=80',
    alt: 'Golden retriever puppy sitting outdoors',
  },
  {
    id: 'maple-lab',
    name: 'Maple',
    tagline: 'Labrador · tail never stops; great with kids.',
    priceCentsPerDay: 7200,
    image:
      'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=600&q=80',
    alt: 'Yellow lab puppy resting',
  },
  {
    id: 'biscuit-corgi',
    name: 'Biscuit',
    tagline: 'Corgi · short legs, big personality, picnic specialist.',
    priceCentsPerDay: 6800,
    image:
      'https://images.unsplash.com/photo-1589965710469-b679d00464cb?w=600&q=80',
    alt: 'Corgi puppy looking at camera',
  },
  {
    id: 'juno-beagle',
    name: 'Juno',
    tagline: 'Beagle · nose-led adventures; bring snacks.',
    priceCentsPerDay: 6500,
    image:
      'https://images.unsplash.com/photo-1505628346881-b72b69eac8bd?w=600&q=80',
    alt: 'Beagle puppy',
  },
  {
    id: 'nova-husky',
    name: 'Nova',
    tagline: 'Husky mix · high energy; best on big park days.',
    priceCentsPerDay: 7900,
    image:
      'https://images.unsplash.com/photo-1605568427561-40dd23c2acea?w=600&q=80',
    alt: 'Fluffy husky puppy',
  },
  {
    id: 'pip-terrier',
    name: 'Pip',
    tagline: 'Terrier mix · pocket-sized chaos in the best way.',
    priceCentsPerDay: 6200,
    image:
      'https://images.unsplash.com/photo-1534361960057-19889db9621e?w=600&q=80',
    alt: 'Small terrier puppy playing',
  },
]
