-- =============================================
-- PROFILES
-- =============================================
CREATE TABLE profiles (
  address      TEXT PRIMARY KEY,
  username     TEXT UNIQUE,
  bio          TEXT CHECK (char_length(bio) <= 160),
  skills       TEXT[]  DEFAULT '{}',
  avatar_url   TEXT,
  dog_balance  BIGINT  DEFAULT 0,
  tier         TEXT    DEFAULT 'community'
               CHECK (tier IN ('community', 'holder', 'elite')),
  community_points INTEGER DEFAULT 0,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- AUTH NONCES  (Bitcoin wallet challenge-response)
-- =============================================
CREATE TABLE auth_nonces (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  address    TEXT        NOT NULL,
  nonce      TEXT        NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used       BOOLEAN     DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX auth_nonces_address_idx ON auth_nonces(address);
CREATE INDEX auth_nonces_expires_idx ON auth_nonces(expires_at);

-- =============================================
-- POSTS  (Feed)
-- =============================================
CREATE TABLE posts (
  id             UUID  PRIMARY KEY DEFAULT gen_random_uuid(),
  author_address TEXT  NOT NULL REFERENCES profiles(address) ON DELETE CASCADE,
  content        TEXT  NOT NULL CHECK (char_length(content) <= 280),
  tags           TEXT[] DEFAULT '{}',
  like_count     INTEGER DEFAULT 0,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX posts_created_at_idx ON posts(created_at DESC);
CREATE INDEX posts_author_idx     ON posts(author_address);

-- =============================================
-- LIKES
-- =============================================
CREATE TABLE likes (
  post_id      UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  voter_address TEXT NOT NULL REFERENCES profiles(address) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (post_id, voter_address)
);

CREATE OR REPLACE FUNCTION update_like_count()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE posts SET like_count = like_count + 1 WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE posts SET like_count = GREATEST(like_count - 1, 0) WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER likes_count_trigger
AFTER INSERT OR DELETE ON likes
FOR EACH ROW EXECUTE FUNCTION update_like_count();

-- =============================================
-- GOVERNANCE PROPOSALS
-- =============================================
CREATE TABLE proposals (
  id             UUID  PRIMARY KEY DEFAULT gen_random_uuid(),
  code           TEXT  UNIQUE NOT NULL,
  title          TEXT  NOT NULL,
  description    TEXT  NOT NULL,
  author_address TEXT  REFERENCES profiles(address),
  status         TEXT  DEFAULT 'active'
                 CHECK (status IN ('active', 'closed', 'passed', 'rejected')),
  closes_at      TIMESTAMPTZ NOT NULL,
  yes_dog        BIGINT  DEFAULT 0,
  no_dog         BIGINT  DEFAULT 0,
  vote_count     INTEGER DEFAULT 0,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- VOTES
-- =============================================
CREATE TABLE votes (
  proposal_id          UUID NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  voter_address        TEXT NOT NULL REFERENCES profiles(address) ON DELETE CASCADE,
  choice               TEXT NOT NULL CHECK (choice IN ('yes', 'no')),
  dog_balance_snapshot BIGINT NOT NULL,
  created_at           TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (proposal_id, voter_address)
);

CREATE OR REPLACE FUNCTION update_vote_totals()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.choice = 'yes' THEN
    UPDATE proposals
      SET yes_dog    = yes_dog + NEW.dog_balance_snapshot,
          vote_count = vote_count + 1
      WHERE id = NEW.proposal_id;
  ELSE
    UPDATE proposals
      SET no_dog     = no_dog + NEW.dog_balance_snapshot,
          vote_count = vote_count + 1
      WHERE id = NEW.proposal_id;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER votes_totals_trigger
AFTER INSERT ON votes
FOR EACH ROW EXECUTE FUNCTION update_vote_totals();

-- =============================================
-- INITIATIVES
-- =============================================
CREATE TABLE initiatives (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type                TEXT NOT NULL
                      CHECK (type IN ('GROUP_BUY','SOCIAL_PUSH','HOLD_EVENT','AWARENESS')),
  status              TEXT DEFAULT 'upcoming'
                      CHECK (status IN ('active','upcoming','completed')),
  title               TEXT NOT NULL,
  description         TEXT CHECK (char_length(description) <= 500),
  author_address      TEXT NOT NULL REFERENCES profiles(address),
  min_dog             BIGINT  DEFAULT 0,
  target_date         TIMESTAMPTZ,
  target_participants INTEGER DEFAULT 100,
  participant_count   INTEGER DEFAULT 0,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- INITIATIVE REGISTRATIONS
-- =============================================
CREATE TABLE initiative_registrations (
  initiative_id UUID NOT NULL REFERENCES initiatives(id) ON DELETE CASCADE,
  user_address  TEXT NOT NULL REFERENCES profiles(address) ON DELETE CASCADE,
  registered_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (initiative_id, user_address)
);

CREATE OR REPLACE FUNCTION update_participant_count()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE initiatives SET participant_count = participant_count + 1 WHERE id = NEW.initiative_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE initiatives SET participant_count = GREATEST(participant_count - 1, 0) WHERE id = OLD.initiative_id;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER registrations_count_trigger
AFTER INSERT OR DELETE ON initiative_registrations
FOR EACH ROW EXECUTE FUNCTION update_participant_count();

-- =============================================
-- INITIATIVE PROOFS
-- =============================================
CREATE TABLE initiative_proofs (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  initiative_id  UUID NOT NULL REFERENCES initiatives(id) ON DELETE CASCADE,
  user_address   TEXT NOT NULL REFERENCES profiles(address) ON DELETE CASCADE,
  file_url       TEXT NOT NULL,
  status         TEXT DEFAULT 'pending'
                 CHECK (status IN ('pending','approved','rejected')),
  points_awarded INTEGER DEFAULT 0,
  submitted_at   TIMESTAMPTZ DEFAULT NOW(),
  reviewed_at    TIMESTAMPTZ,
  UNIQUE (initiative_id, user_address)
);

CREATE OR REPLACE FUNCTION award_community_points()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status = 'pending' THEN
    UPDATE profiles
      SET community_points = community_points + 10
      WHERE address = NEW.user_address;
    UPDATE initiative_proofs
      SET points_awarded = 10,
          reviewed_at    = NOW()
      WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER proof_approval_trigger
AFTER UPDATE ON initiative_proofs
FOR EACH ROW EXECUTE FUNCTION award_community_points();

-- =============================================
-- BUSINESS OPPORTUNITIES
-- =============================================
CREATE TABLE opportunities (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type           TEXT NOT NULL
                 CHECK (type IN ('INVESTMENT','PARTNERSHIP','SERVICE','JOB','COLLAB')),
  title          TEXT NOT NULL,
  description    TEXT CHECK (char_length(description) <= 300),
  author_address TEXT NOT NULL REFERENCES profiles(address),
  sectors        TEXT[] DEFAULT '{}',
  details        TEXT,
  interest_count INTEGER DEFAULT 0,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- OPPORTUNITY INTERESTS
-- =============================================
CREATE TABLE opportunity_interests (
  opportunity_id UUID NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  user_address   TEXT NOT NULL REFERENCES profiles(address) ON DELETE CASCADE,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (opportunity_id, user_address)
);

CREATE OR REPLACE FUNCTION update_interest_count()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE opportunities SET interest_count = interest_count + 1 WHERE id = NEW.opportunity_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE opportunities SET interest_count = GREATEST(interest_count - 1, 0) WHERE id = OLD.opportunity_id;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER interest_count_trigger
AFTER INSERT OR DELETE ON opportunity_interests
FOR EACH ROW EXECUTE FUNCTION update_interest_count();

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE profiles              ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposals             ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE initiatives           ENABLE ROW LEVEL SECURITY;
ALTER TABLE initiative_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE initiative_proofs     ENABLE ROW LEVEL SECURITY;
ALTER TABLE opportunities         ENABLE ROW LEVEL SECURITY;
ALTER TABLE opportunity_interests ENABLE ROW LEVEL SECURITY;

-- All reads are public (tier checks happen in server functions via JWT)
CREATE POLICY "profiles_read_all"   ON profiles   FOR SELECT USING (true);
CREATE POLICY "posts_read_all"      ON posts       FOR SELECT USING (true);
CREATE POLICY "proposals_read_all"  ON proposals   FOR SELECT USING (true);
CREATE POLICY "votes_read_all"      ON votes       FOR SELECT USING (true);
CREATE POLICY "initiatives_read_all" ON initiatives FOR SELECT USING (true);
CREATE POLICY "opportunities_read_all" ON opportunities FOR SELECT USING (true);

-- Writes use current_setting set by server functions before each operation
CREATE POLICY "profiles_insert"   ON profiles   FOR INSERT
  WITH CHECK (address = current_setting('app.current_address', true));
CREATE POLICY "profiles_update"   ON profiles   FOR UPDATE
  USING (address = current_setting('app.current_address', true));
CREATE POLICY "posts_insert"      ON posts      FOR INSERT
  WITH CHECK (author_address = current_setting('app.current_address', true));
CREATE POLICY "votes_insert"      ON votes      FOR INSERT
  WITH CHECK (voter_address = current_setting('app.current_address', true));
CREATE POLICY "opportunities_insert" ON opportunities FOR INSERT
  WITH CHECK (author_address = current_setting('app.current_address', true));
CREATE POLICY "likes_insert"      ON likes      FOR INSERT
  WITH CHECK (voter_address = current_setting('app.current_address', true));
CREATE POLICY "likes_delete"      ON likes      FOR DELETE
  USING (voter_address = current_setting('app.current_address', true));
CREATE POLICY "initiative_reg_insert" ON initiative_registrations FOR INSERT
  WITH CHECK (user_address = current_setting('app.current_address', true));
CREATE POLICY "initiative_proofs_insert" ON initiative_proofs FOR INSERT
  WITH CHECK (user_address = current_setting('app.current_address', true));
CREATE POLICY "opportunity_interests_insert" ON opportunity_interests FOR INSERT
  WITH CHECK (user_address = current_setting('app.current_address', true));

-- =============================================
-- SEED DATA
-- =============================================
INSERT INTO proposals (code, title, description, status, closes_at, yes_dog, no_dog, vote_count)
VALUES
  ('DOG-8',
   'Allocate 2% of treasury to partnership marketing',
   'Use 2% of the community treasury to fund partnership campaigns with major BTC ecosystem projects over Q3 2025.',
   'active',
   NOW() + INTERVAL '7 days',
   68400000000, 31600000000, 4821),
  ('DOG-9',
   'Add liquidity pool on new DEX using 1% treasury',
   'Bootstrap liquidity on a newly launched Runes DEX to deepen markets and reduce slippage.',
   'active',
   NOW() + INTERVAL '10 days',
   81000000000, 19000000000, 2108),
  ('DOG-7',
   'Approve new community roadmap Q3 2025',
   'Roadmap includes governance v2, treasury transparency reports, and expanded events.',
   'passed',
   NOW() - INTERVAL '5 days',
   74000000000, 26000000000, 6432);
