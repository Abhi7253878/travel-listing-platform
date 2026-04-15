const Review = require("../models/review.js");
const Listing = require("../models/listing.js");

// Create a review for a listing
module.exports.createReview = async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  const newReview = new Review(req.body.review);
  newReview.author = req.user._id;
  listing.reviews.push(newReview);
  await newReview.save();
  await listing.save();
  req.flash("success", "Review added!");
  res.redirect(`/listings/${req.params.id}`);
};

// Delete a review
module.exports.destroyReview = async (req, res) => {
  const { id, reviewId } = req.params;
  // Pull the review reference out of the listing's reviews array
  await Listing.findByIdAndUpdate(id, { $pull: { reviews: reviewId } });
  await Review.findByIdAndDelete(reviewId);
  req.flash("success", "Review deleted!");
  res.redirect(`/listings/${id}`);
};