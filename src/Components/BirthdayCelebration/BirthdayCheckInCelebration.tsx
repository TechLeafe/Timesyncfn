import { useEffect, useState } from "react";
import BirthdayCelebration from "./BirthdayCelebration";

const BirthdayCheckInCelebration = () => {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem("birthday-celebration-checkin") === "true") {
      sessionStorage.removeItem("birthday-celebration-checkin");
      setActive(true);
    }
  }, []);

  return (
    <BirthdayCelebration
      active={active}
      birthdayName="Raja"
      birthdayPhoto={`${import.meta.env.BASE_URL}raja.png`}
    />
  );
};

export default BirthdayCheckInCelebration;
