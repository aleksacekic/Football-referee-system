using FootballRef.Api.Matches;
using FootballRef.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace FootballRef.Api.Data;

// Izmisljeni podaci za razvoj (dotnet run -- --seed) i za javni demo (Demo:Enabled).
// Radi samo nad praznom bazom.
public static class DevSeeder
{
    private sealed record Squad(Team Team, List<Member> Starters, List<Member> Bench, List<Member> Staff);

    // Vraca false ako baza vec ima podatke (tada nista ne menja).
    public static async Task<bool> RunAsync(AppDbContext db, string password)
    {
        if (await db.Users.AnyAsync() || await db.Clubs.AnyAsync()) return false;

        await using var transaction = await db.Database.BeginTransactionAsync();

        var today = LocalTime.Today;

        // ---------- nalozi ----------
        var hasher = new PasswordHasher<User>();
        User NewUser(string email, string first, string last, UserRole role, string? phone = null)
        {
            var user = new User
            {
                Email = email, FirstName = first, LastName = last, Role = role, Phone = phone, PasswordHash = "",
            };
            user.PasswordHash = hasher.HashPassword(user, password);
            db.Users.Add(user);
            return user;
        }

        // Demo je javan, pa brojevi namerno ne mogu nikoga da pozovu (posle +381 nema mreze 00).
        var admin = NewUser("admin@system.com", "Admin", "System", UserRole.Admin);
        var referee = NewUser("marko.ref@fss.rs", "Marko", "Marković", UserRole.Referee, "+381 00 000 001");
        var assistant = NewUser("marko.ref111@fss.rs", "Babo", "Bajković", UserRole.Referee, "+381 00 000 002");
        var matchDelegate = NewUser("delegat@fss.rs", "Dragan", "Delegatović", UserRole.Delegate, "+381 00 000 003");
        var clubRep = NewUser("aleksa@club.com", "Aleksa", "Cekić", UserRole.ClubRepresentative, "+381 00 000 004");

        assistant.Unavailabilities.Add(new RefereeUnavailability
        {
            DateFrom = today.AddDays(60), DateTo = today.AddDays(70), Reason = "Injury",
        });

        // ---------- klubovi i timovi ----------
        Squad NewSquad(string name, string shortName, (string First, string Last, int Number, PlayerPosition Position)[] starters,
            (string First, string Last, int Number, PlayerPosition Position)[] bench, (string First, string Last, StaffRole Role)[] staff)
        {
            // Bez LogoPath: frontend crta grb u bojama tima.
            var club = new Club { Name = name, ShortName = shortName };
            var team = new Team { Club = club, Category = TeamCategory.Cadet, Name = name };
            db.Teams.Add(team);

            Member Join(Member member, int? number)
            {
                team.Members.Add(new TeamMember { Member = member, ShirtNumber = number, JoinedOn = today.AddYears(-1) });
                return member;
            }
            Member Player((string First, string Last, int Number, PlayerPosition Position) p) =>
                Join(new Member { FirstName = p.First, LastName = p.Last, Type = MemberType.Player, Position = p.Position }, p.Number);

            return new Squad(
                team,
                starters.Select(Player).ToList(),
                bench.Select(Player).ToList(),
                staff.Select(s => Join(new Member { FirstName = s.First, LastName = s.Last, Type = MemberType.Staff, StaffRole = s.Role }, null)).ToList());
        }

        var radnicki = NewSquad("FK Radnički Niš", "RDN",
            [("Nikola", "Nikolić", 9, PlayerPosition.Fw), ("Marko", "Marković", 11, PlayerPosition.Mf), ("Aleksa", "Alić", 10, PlayerPosition.Fw)],
            [("Luka", "Lukić", 14, PlayerPosition.Mf), ("Filip", "Filipović", 18, PlayerPosition.Df)],
            [("Milan", "Jovanović", StaffRole.HeadCoach), ("Petar", "Petrović", StaffRole.Physio)]);
        var dubocica = NewSquad("FK Dubočica", "DUB",
            [("Stefan", "Stojanović", 7, PlayerPosition.Df), ("Milan", "Milanović", 11, PlayerPosition.Mf)],
            [("Jovan", "Jovanović", 15, PlayerPosition.Fw), ("Ivan", "Ivanović", 16, PlayerPosition.Mf)],
            [("Dragan", "Dragić", StaffRole.HeadCoach)]);
        var pirot = NewSquad("FK Pirot", "PIR",
            [("Nemanja", "Nikolić", 1, PlayerPosition.Gk), ("Sadad", "Sadadović", 7, PlayerPosition.Df), ("Uroš", "Petrović", 5, PlayerPosition.Df)],
            [("Stefan", "Ilić", 12, PlayerPosition.Mf)],
            [("Zoran", "Zorić", StaffRole.HeadCoach)]);

        radnicki.Team.Club.Representatives.Add(new ClubRepresentative { User = clubRep });

        // ---------- takmicenje ----------
        var seasonYear = today.Month >= 7 ? today.Year : today.Year - 1;
        var competition = new Competition
        {
            League = new League { Name = "Prva kadetska liga JUG" },
            Season = new Season
            {
                Name = $"{seasonYear}/{(seasonYear + 1) % 100:00}",
                StartDate = new DateOnly(seasonYear, 7, 1),
                EndDate = new DateOnly(seasonYear + 1, 6, 30),
            },
        };
        competition.Teams.AddRange(new[] { radnicki, dubocica, pirot }.Select(s => new CompetitionTeam { Team = s.Team }));
        db.Competitions.Add(competition);

        var cair = new Venue { Name = "Čair", City = "Niš" };
        var pirotStadium = new Venue { Name = "Dragan Nikolić", City = "Pirot" };
        var leskovac = new Venue { Name = "Gradski stadion", City = "Leskovac" };

        // Timovi se cuvaju pre meceva, da veza mec -> tim u takmicenju vec postoji.
        await db.SaveChangesAsync();

        // ---------- mecevi ----------
        Match NewMatch(int round, Squad home, Squad away, int daysFromToday, int hour, Venue venue, bool withAssistant = true)
        {
            var match = new Match
            {
                Competition = competition, Round = round,
                HomeTeam = home.Team, AwayTeam = away.Team,
                HomeTeamId = home.Team.Id, AwayTeamId = away.Team.Id,
                KickoffAt = LocalTime.ToUtc(today.AddDays(daysFromToday), new TimeOnly(hour, 0)),
                Venue = venue, CreatedBy = admin,
            };
            match.Officials.Add(new MatchOfficial { Role = OfficialRole.Referee, User = referee });
            if (withAssistant) match.Officials.Add(new MatchOfficial { Role = OfficialRole.Assistant1, User = assistant });
            match.Officials.Add(new MatchOfficial { Role = OfficialRole.Delegate, User = matchDelegate });

            foreach (var squad in new[] { home, away })
            {
                int? Number(Member m) => squad.Team.Members.First(x => x.Member == m).ShirtNumber;
                LineupEntry Entry(Member m, LineupRole role, bool captain = false) => new()
                {
                    Member = m, MemberId = m.Id, Team = squad.Team, TeamId = squad.Team.Id,
                    Role = role, ShirtNumber = Number(m), IsCaptain = captain,
                };
                match.Lineup.AddRange(squad.Starters.Select((m, i) => Entry(m, LineupRole.Starter, i == 0)));
                match.Lineup.AddRange(squad.Bench.Select(m => Entry(m, LineupRole.Substitute)));
                match.Lineup.AddRange(squad.Staff.Select(m => Entry(m, LineupRole.Staff)));
            }
            db.Matches.Add(match);
            return match;
        }

        void Finish(Match match, int addedFirst, int addedSecond)
        {
            var secondStart = match.KickoffAt.AddMinutes(60);
            match.Phases.Add(new MatchPhase
            {
                Phase = HalfType.FirstHalf, StartedAt = match.KickoffAt,
                EndedAt = match.KickoffAt.AddMinutes(45 + addedFirst), AddedMinutes = addedFirst,
            });
            match.Phases.Add(new MatchPhase
            {
                Phase = HalfType.SecondHalf, StartedAt = secondStart,
                EndedAt = secondStart.AddMinutes(45 + addedSecond), AddedMinutes = addedSecond,
            });
            match.Status = MatchStatus.Played;
            match.LockedBy = referee;
            match.LockedAt = secondStart.AddMinutes(75);
        }

        void AddEvent(Match match, Squad squad, Member member, EventType type, int minute, Member? goesOff = null, string? reason = null) =>
            db.MatchEvents.Add(new MatchEvent
            {
                Match = match, TeamId = squad.Team.Id,
                Member = match.Lineup.First(x => x.Member == member),
                RelatedMember = goesOff is null ? null : match.Lineup.First(x => x.Member == goesOff),
                Type = type, Phase = minute <= 45 ? EventPhase.FirstHalf : EventPhase.SecondHalf, Minute = minute,
                Reason = reason, CreatedBy = referee,
            });

        // odigrani
        var m1 = NewMatch(9, radnicki, dubocica, -21, 15, cair);
        Finish(m1, 1, 3); // 2:1
        AddEvent(m1, radnicki, radnicki.Starters[0], EventType.Goal, 23);
        AddEvent(m1, radnicki, radnicki.Starters[1], EventType.YellowCard, 55, reason: "Rough start");
        AddEvent(m1, radnicki, radnicki.Starters[2], EventType.Goal, 60);
        AddEvent(m1, radnicki, radnicki.Bench[0], EventType.Substitution, 70, goesOff: radnicki.Starters[1]);
        AddEvent(m1, dubocica, dubocica.Starters[0], EventType.Goal, 75);

        var m2 = NewMatch(10, pirot, radnicki, -14, 16, pirotStadium);
        Finish(m2, 1, 3); // 1:0
        AddEvent(m2, pirot, pirot.Starters[2], EventType.Goal, 52);

        var m3 = NewMatch(11, dubocica, pirot, -7, 12, leskovac, withAssistant: false);
        Finish(m3, 1, 4); // 1:2
        AddEvent(m3, dubocica, dubocica.Starters[1], EventType.Goal, 30);
        AddEvent(m3, pirot, pirot.Starters[1], EventType.Goal, 40);
        AddEvent(m3, pirot, pirot.Starters[1], EventType.Goal, 88);

        m1.RefereeNote = "The match started on time. There were no incidents before, during or after the match.";

        // m3 je namerno bez kilometraze, da unos moze da se isproba
        void AddMileage(Match match, User user, int kilometers) =>
            Mileage.Set(match.Officials.First(o => o.User == user), kilometers);
        AddMileage(m1, referee, 24);
        AddMileage(m1, assistant, 18);
        AddMileage(m1, matchDelegate, 92);
        AddMileage(m2, referee, 156);
        AddMileage(m2, assistant, 148);

        // Poslate ocene na m1; m2 i m3 su bez njih, da delegat moze da ih isproba.
        m1.Officials.First(o => o.Role == OfficialRole.Referee).Assessment = new Assessment
        {
            Author = matchDelegate, Mark = 8.4m, Difficulty = MatchDifficulty.Normal, SubmittedAt = m1.LockedAt!.Value.AddHours(3),
            Notes =
            [
                new() { Section = AssessmentSection.General, Text = "Sunny and warm.\nGrass pitch in good condition.\nThe spectators did not disturb the match.\nAn even match with many chances." },
                new() { Section = AssessmentSection.MatchControl, Text = "Applied the Laws of the Game consistently. Clear whistle and signals, good tactical approach." },
                new() { Section = AssessmentSection.DisciplinaryControl, Text = "The match was fair. Calm when showing cards, and the players accepted the decisions." },
                new() { Section = AssessmentSection.PhysicalCondition, Text = "Well prepared. Moves on a wide diagonal and keeps a good view of play." },
                new() { Section = AssessmentSection.Teamwork, Text = "Good eye contact with the assistant referees. No conflicting decisions." },
                new() { Section = AssessmentSection.Personality, Text = "Calm, confident and fair to both teams." },
                new() { Section = AssessmentSection.FinalConclusion, Text = "Good management of the game and full control of player behaviour." },
                new() { Section = AssessmentSection.PositivePoints, Text = "Advantage, positioning, communication with the players." },
                new() { Section = AssessmentSection.PointsForImprovement, Text = "Take a wider position at corner kicks." },
            ],
            Situations =
            [
                new() { Section = AssessmentSection.MatchControl, Minute = 12, Description = "Good decision to award a foul on away player number 7." },
                new() { Section = AssessmentSection.MatchControl, Minute = 60, Description = "Good advantage for the home team, which led to a goal." },
                new() { Section = AssessmentSection.DisciplinaryControl, Minute = 55, Description = "Correct yellow card for home player number 11, for a rough start." },
                new() { Section = AssessmentSection.PhysicalCondition, Minute = 75, Description = "Followed a fast counter-attack with a sprint and was close to play." },
            ],
            Ratings =
            [
                new() { Criterion = AssessmentCriterion.CloseToPlay, Rating = Rating.Plus },
                new() { Criterion = AssessmentCriterion.DiagonalMovement, Rating = Rating.Neutral },
                new() { Criterion = AssessmentCriterion.ReadyToAct, Rating = Rating.Plus },
                new() { Criterion = AssessmentCriterion.EntersPenaltyArea, Rating = Rating.Neutral },
                new() { Criterion = AssessmentCriterion.RestartPositioning, Rating = Rating.Minus },
            ],
        };
        m1.Officials.First(o => o.Role == OfficialRole.Assistant1).Assessment = new Assessment
        {
            Author = matchDelegate, Mark = 8.3m, Difficulty = MatchDifficulty.Normal, SubmittedAt = m1.LockedAt!.Value.AddHours(3),
            Notes = [new() { Section = AssessmentSection.General, Text = "Good teamwork with the referee. Focused, with good use of the \"wait and see\" technique." }],
            Situations = [new() { Section = AssessmentSection.Performance, Minute = 33, Description = "Well positioned, clearly saw and signalled a hidden foul." }],
            Ratings =
            [
                new() { Criterion = AssessmentCriterion.OffsideDecisions, Rating = Rating.Neutral },
                new() { Criterion = AssessmentCriterion.AssistantPositioning, Rating = Rating.Neutral },
                new() { Criterion = AssessmentCriterion.RefereeTeamwork, Rating = Rating.Neutral },
                new() { Criterion = AssessmentCriterion.NearbyFouls, Rating = Rating.Plus },
                new() { Criterion = AssessmentCriterion.RestartControl, Rating = Rating.Neutral },
            ],
        };

        // zakazani
        NewMatch(12, radnicki, dubocica, 7, 15, cair);
        NewMatch(13, pirot, radnicki, 14, 16, pirotStadium);
        NewMatch(14, dubocica, pirot, 21, 12, leskovac, withAssistant: false);

        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return true;
    }
}
