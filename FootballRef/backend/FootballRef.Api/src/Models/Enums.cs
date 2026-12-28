namespace FootballRef.Api.Models;

// U bazi se cuvaju kao tekst (npr. FirstHalf -> FIRST_HALF), vidi EnumMapping.

public enum UserRole { Admin, Referee, Delegate, ClubRepresentative }

public enum TeamCategory { Senior, Youth, Cadet, Pioneer, Petlic }

public enum MemberType { Player, Staff }

public enum PlayerPosition { Gk, Df, Mf, Fw }

public enum StaffRole { HeadCoach, AssistantCoach, GoalkeeperCoach, Physio, Doctor, TeamManager }

public enum MatchStatus { Scheduled, Live, Played }

public enum OfficialRole { Referee, Assistant1, Assistant2, FourthOfficial, Delegate, Var, Avar }

public enum LineupRole { Starter, Substitute, Staff }

public enum EventType { Goal, OwnGoal, Penalty, MissedPenalty, YellowCard, RedCard, Substitution }

public enum EventPhase { BeforeMatch, FirstHalf, SecondHalf, AfterMatch }

public enum HalfType { FirstHalf, SecondHalf }

public enum DocumentType { Mup }
