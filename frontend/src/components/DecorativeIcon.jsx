import React from "react";

const DecorativeIcon = ({ icon: Icon, ...props }) => {
  if (!Icon) {
    return null;
  }

  return <Icon aria-hidden="true" focusable="false" {...props} />;
};

export default DecorativeIcon;
