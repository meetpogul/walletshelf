with defaults(name, icon, color, type) as (
  values
    ('Food & Dining', '🍽️', '#F97316', 'expense'),
    ('Transportation', '🚗', '#3B82F6', 'expense'),
    ('Shopping', '🛍️', '#EC4899', 'expense'),
    ('Housing & Rent', '🏠', '#8B5CF6', 'expense'),
    ('Utilities', '💡', '#EAB308', 'expense'),
    ('Healthcare', '🏥', '#EF4444', 'expense'),
    ('Entertainment', '🎬', '#A855F7', 'expense'),
    ('Education', '📚', '#06B6D4', 'expense'),
    ('Investments', '📈', '#10B981', 'expense'),
    ('Salary', '💰', '#22C55E', 'income'),
    ('Freelance', '💻', '#14B8A6', 'income'),
    ('Other Income', '💵', '#84CC16', 'income'),
    ('Miscellaneous', '📦', '#64748B', 'expense')
)
insert into public.categories (user_id, name, icon, color, type, is_default)
select null, defaults.name, defaults.icon, defaults.color, defaults.type, true
from defaults
where not exists (
  select 1
  from public.categories existing
  where existing.user_id is null
    and lower(existing.name) = lower(defaults.name)
);

with defaults(name, icon, color, type) as (
  values
    ('Food & Dining', '🍽️', '#F97316', 'expense'),
    ('Transportation', '🚗', '#3B82F6', 'expense'),
    ('Shopping', '🛍️', '#EC4899', 'expense'),
    ('Housing & Rent', '🏠', '#8B5CF6', 'expense'),
    ('Utilities', '💡', '#EAB308', 'expense'),
    ('Healthcare', '🏥', '#EF4444', 'expense'),
    ('Entertainment', '🎬', '#A855F7', 'expense'),
    ('Education', '📚', '#06B6D4', 'expense'),
    ('Investments', '📈', '#10B981', 'expense'),
    ('Salary', '💰', '#22C55E', 'income'),
    ('Freelance', '💻', '#14B8A6', 'income'),
    ('Other Income', '💵', '#84CC16', 'income'),
    ('Miscellaneous', '📦', '#64748B', 'expense')
)
update public.categories existing
set
  icon = defaults.icon,
  color = defaults.color,
  type = defaults.type,
  is_default = true,
  deleted_at = null
from defaults
where existing.user_id is null
  and lower(existing.name) = lower(defaults.name);
