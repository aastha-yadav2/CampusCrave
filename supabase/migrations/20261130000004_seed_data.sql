-- ==============================================================================
-- CAMPUS CRAVE — Migration 0004: Reference Seed Data
-- Phase 4.1: Initial Campuses, Restaurants & Menus
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Seed Campuses
-- ------------------------------------------------------------------------------
insert into public.campuses (slug, name, university_name, city, state, zones, is_active)
values
(
    'srhu-dehradun',
    'SRHU Campus, Dehradun',
    'Swami Rama Himalayan University',
    'Dehradun',
    'Uttarakhand',
    array[
        'Main Campus (Central Quad)',
        'Hostel Block A & B',
        'Hostel Block C & D',
        'Library & Academic Block',
        'Medical Wing / Hospital'
    ],
    true
),
(
    'bits-pilani',
    'BITS Pilani',
    'Birla Institute of Technology and Science',
    'Pilani',
    'Rajasthan',
    array[
        'ANC Quad',
        'Vyas / Gandhi Bhavan',
        'NAB Complex',
        'Student Activity Center (SAC)'
    ],
    true
),
(
    'iit-delhi',
    'IIT Delhi, Hauz Khas',
    'Indian Institute of Technology Delhi',
    'New Delhi',
    'Delhi',
    array[
        'Nilgiri & Karakoram Hostels',
        'Kumaon & Aravali Hostels',
        'LHC Academic Block',
        'SAC Central Lawn'
    ],
    true
),
(
    'mit-manipal',
    'MIT Manipal',
    'Manipal Institute of Technology',
    'Manipal',
    'Karnataka',
    array[
        'FC-1 Food Court Zone',
        'Block 10 & 11 Hostels',
        'Student Plaza',
        'AB-5 Academic Complex'
    ],
    true
)
on conflict (slug) do update set
    zones = excluded.zones,
    is_active = excluded.is_active;

-- ------------------------------------------------------------------------------
-- 2. Seed Restaurants
-- ------------------------------------------------------------------------------
insert into public.restaurants (name, slug, category, description, image_url, is_active)
values
(
    'Burger Barn',
    'burger-barn',
    'Burgers',
    'Smash patties, brioche buns, truffle fries & thick milkshakes',
    'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=85',
    true
),
(
    'Momo Junction',
    'momo-junction',
    'Momos',
    'Authentic Darjeeling steamed, fried & kurkure momos with spicy chutney',
    'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=85',
    true
),
(
    'Pizza Theory',
    'pizza-theory',
    'Pizza',
    'Artisanal sourdough pizzas, loaded calzones & cheesy garlic bread',
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=85',
    true
),
(
    'Biryani Blues',
    'biryani-blues',
    'Biryani',
    'Authentic dum biryani handis, mirchi ka salan & burani raita',
    'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=85',
    true
),
(
    'Wok & Roll Chinese',
    'wok-and-roll-chinese',
    'Chinese',
    'Hakka noodles, manchurian, chilli paneer & sizzling spring rolls',
    'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=900&q=85',
    true
),
(
    'Chaayos',
    'chaayos',
    'Snacks',
    'Kulhad chai flasks, bun maska, samosas & evening campus snacks',
    'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=85',
    true
),
(
    'The Dessert Lab',
    'the-dessert-lab',
    'Desserts',
    'Belgian waffles, warm walnut brownies, gelato & thick shakes',
    'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=900&q=85',
    true
)
on conflict (slug) do update set
    description = excluded.description,
    image_url = excluded.image_url;

-- ------------------------------------------------------------------------------
-- 3. Seed Menu Items
-- ------------------------------------------------------------------------------
do $$
declare
    r_burger uuid;
    r_momo uuid;
    r_pizza uuid;
    r_biryani uuid;
begin
    select id into r_burger from public.restaurants where slug = 'burger-barn';
    select id into r_momo from public.restaurants where slug = 'momo-junction';
    select id into r_pizza from public.restaurants where slug = 'pizza-theory';
    select id into r_biryani from public.restaurants where slug = 'biryani-blues';

    if r_burger is not null then
        insert into public.menu_items (restaurant_id, name, price, description, is_veg, is_popular) values
        (r_burger, 'Classic Smash Burger + Fries', 179.00, 'Juicy smashed patty, melted cheese, secret house sauce, toasted brioche', false, true),
        (r_burger, 'Crispy Paneer Makhani Burger', 169.00, 'Crispy spiced paneer patty, tandoori makhani spread, crunchy lettuce', true, false),
        (r_burger, 'Double Cheese Bacon Smash', 239.00, 'Two smash patties, double cheddar cheese, crispy smoked bacon', false, false),
        (r_burger, 'Truffle Parmesan Waffle Fries', 129.00, 'Crinkle waffle fries drizzled with truffle mayo & shaved parmesan', true, true);
    end if;

    if r_momo is not null then
        insert into public.menu_items (restaurant_id, name, price, description, is_veg, is_popular) values
        (r_momo, 'Darjeeling Steamed Chicken Momos (8 pcs)', 129.00, 'Thin wrapper, spiced minced chicken filling with fiery sesame dip', false, true),
        (r_momo, 'Crispy Corn & Cheese Kurkure Momos (6 pcs)', 119.00, 'Deep fried corn and melted mozzarella stuffing with garlic mayonnaise', true, true),
        (r_momo, 'Pan-Fried Veg Schezwan Momos (8 pcs)', 109.00, 'Pan-seared spiced vegetables tossed in smoky schezwan gravy', true, false);
    end if;

    if r_pizza is not null then
        insert into public.menu_items (restaurant_id, name, price, description, is_veg, is_popular) values
        (r_pizza, 'Farmhouse Veggie Deluxe Pizza (Regular)', 229.00, 'Bell peppers, mushrooms, sweet corn, red paprika & mozzarella on sourdough', true, true),
        (r_pizza, 'Smoky BBQ Chicken Sourdough Pizza', 269.00, 'Shredded smoked chicken, red onions, tangy house BBQ sauce glaze', false, true),
        (r_pizza, 'Stuffed Cheesy Garlic Breadsticks', 119.00, 'Golden baked breadsticks filled with melted cheddar & mozzarella dip', true, false);
    end if;

    if r_biryani is not null then
        insert into public.menu_items (restaurant_id, name, price, description, is_veg, is_popular) values
        (r_biryani, 'Royal Chicken Dum Biryani Handi', 249.00, 'Slow cooked aromatic long-grain basmati with marinated chicken, egg & salan', false, true),
        (r_biryani, 'Paneer Tikka Dum Biryani Handi', 219.00, 'Clay oven tandoori paneer layered with saffron basmati and caramelized onions', true, true),
        (r_biryani, 'Warm Gulab Jamun (2 pcs)', 59.00, 'Soft fried khoya dumplings soaked in fragrant cardamom rose sugar syrup', true, false);
    end if;
end $$;
