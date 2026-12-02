-- Switching back to single (e.g. picked "with my partner" by mistake, or a
-- break up) ends the couple link for both people, so nobody is left half linked.
create function public.on_back_to_single() returns trigger
language plpgsql security definer set search_path = public as $$
declare partner_id uuid;
begin
  if old.relationship = 'couple' and new.relationship = 'single' then
    for partner_id in
      select case when user_a = new.id then user_b else user_a end
        from pairs where kind = 'couple' and active and new.id in (user_a, user_b)
    loop
      update pairs set active = false where kind = 'couple' and active and new.id in (user_a, user_b);
      update profiles set relationship = 'single' where id = partner_id and relationship = 'couple';
    end loop;
    delete from partner_invites where inviter = new.id and accepted_by is null;
  end if;
  return new;
end $$;

create trigger profiles_back_to_single after update of relationship on public.profiles
  for each row execute function public.on_back_to_single();
